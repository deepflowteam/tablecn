#!/usr/bin/env node
/**
 * `pnpm registry:build`: writes `registry.json` from the source tree, then
 * `shadcn-svelte registry build` writes the item JSON into `r/`.
 * `pnpm registry:check`: builds into a temp folder and exits 1 when the
 * committed `registry.json` or `r/` differ from it. `--out <dir>` builds into
 * `<dir>` instead of the package (the install test serves that copy).
 *
 * One item, `tablecn`: every file below the table folder and the date picker
 * folder, so a new file is picked up without an edit here. It installs under
 * the components alias, the table in `tablecn/` and the date picker in
 * `tablecn/date-picker/`; the source folders keep their names, which the core
 * sync depends on. The npm `dependencies` and the `registryDependencies` come
 * from the imports of the item's files: a package at the spec of this
 * package.json, a shadcn-svelte part by its name.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PKG = path.resolve(import.meta.dirname, '..');
const CLI = path.join(PKG, 'node_modules/.bin/shadcn-svelte');
const pkg = JSON.parse(fs.readFileSync(path.join(PKG, 'package.json'), 'utf8'));

/**
 * `registry:component` installs below the components alias; each source
 * folder lands at its `target` below it.
 */
const ITEM = {
  name: 'tablecn',
  type: 'registry:component',
  title: 'tablecn (Svelte)',
  description:
    'A fully featured data table on TanStack Table and shadcn-svelte, ported from material-react-table, with the date picker its date filters use. Lucide icons.',
  sources: [
    { dir: 'src/components/ui/shadcn-table', target: 'tablecn' },
    { dir: 'src/components/date-picker', target: 'tablecn/date-picker' },
  ],
};

// `registry build` replaces the components alias before the ui alias, which
// would turn `@/components/ui/<part>` into `$COMPONENTS$/ui/<part>`; the
// components alias is left to `installedImport`. On `add` the CLI replaces
// each placeholder on its own, so `$COMPONENTS$` and `$UI$` do not interact.
const ALIASES = {
  ui: '@/components/ui',
  utils: '@/lib/utils',
  lib: '@/lib',
  hooks: '@/hooks',
};

/** An import prefix in the built content, its placeholder and its folder. */
const PREFIXES = [
  ...Object.entries(ALIASES).map(([name, alias]) => {
    const placeholder = `$${name.toUpperCase()}$`;
    return {
      prefix: placeholder,
      placeholder,
      dir: alias.replace('@/', 'src/'),
    };
  }),
  {
    prefix: '@/components',
    placeholder: '$COMPONENTS$',
    dir: 'src/components',
  },
];

/** The source folder of the item that holds `file` (relative to PKG). */
const sourceOf = (file) =>
  ITEM.sources.find(({ dir }) => file === dir || file.startsWith(`${dir}/`));

/** Where `file` of a source folder lands, below the components alias. */
const targetOf = (file) => {
  const { dir, target } = sourceOf(file);
  return target + file.slice(dir.length);
};

/** Files below `dir`, `/`-joined and relative to PKG, sorted. */
const walk = (dir) =>
  fs
    .readdirSync(path.join(PKG, dir), { withFileTypes: true })
    .flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      return entry.isDirectory() ? walk(rel) : [rel];
    })
    .sort();

/** `from '<specifier>'`, `import '<specifier>'` and `import('<specifier>')`. */
const IMPORT = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"]+)\2/g;

const specifiers = (file) =>
  [...fs.readFileSync(path.join(PKG, file), 'utf8').matchAll(IMPORT)].map(
    (match) => match[3],
  );

const packageName = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

/** The dependencies of the item, from the imports of its files. */
const dependenciesOf = (files) => {
  const npm = new Set();
  const registry = new Set();
  const problems = [];
  for (const file of files) {
    for (const spec of specifiers(file)) {
      if (spec.startsWith('.')) {
        problems.push(`${file}: ${spec} is relative, import it through @/`);
        continue;
      }
      if (spec === 'svelte' || spec.startsWith('svelte/')) continue;
      if (spec === ALIASES.utils) continue;
      if (spec.startsWith('@/')) {
        const local = spec.slice(2);
        if (sourceOf(`src/${local}`)) continue;
        const part = local.match(/^components\/ui\/([^/]+)$/)?.[1];
        if (part) registry.add(part);
        else
          problems.push(`${file}: ${spec} is neither in the item nor a part`);
        continue;
      }
      const name = packageName(spec);
      const version = pkg.dependencies[name];
      if (version) npm.add(`${name}@${version}`);
      else
        problems.push(`${file}: ${name} is not in package.json dependencies`);
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
  return {
    dependencies: [...npm].sort(),
    registryDependencies: [...registry].sort(),
  };
};

const itemFiles = () => ITEM.sources.flatMap(({ dir }) => walk(dir));

const registryJson = () => ({
  $schema: 'https://shadcn-svelte.com/schema/registry.json',
  name: 'shadcn-table-svelte',
  homepage: 'https://github.com/deepflowteam/tablecn',
  aliases: ALIASES,
  items: [
    {
      name: ITEM.name,
      type: ITEM.type,
      title: ITEM.title,
      description: ITEM.description,
      ...dependenciesOf(itemFiles()),
      devDependencies: [],
      files: itemFiles().map((file) => ({
        path: file,
        type: ITEM.type,
        target: targetOf(file),
      })),
    },
  ],
});

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();

/**
 * A local import as the full path of its installed file with `.ts` as `.js`,
 * the way the shadcn-svelte parts import: a `#lib` subpath import (SvelteKit
 * 3) resolves no extension and no folder index. A file of the item is reached
 * by a relative path from `from` (the importer's target), so it resolves
 * whatever the components alias maps to (a package `exports` map may only
 * expose folder indexes); any other file goes through its alias.
 */
const installedImport = (specifier, from) => {
  const match = PREFIXES.find(
    ({ prefix }) => specifier === prefix || specifier.startsWith(`${prefix}/`),
  );
  if (!match) return specifier;
  const rest = specifier.slice(match.prefix.length);
  const file = path.join(PKG, match.dir + rest);
  const suffix = isFile(file)
    ? ''
    : isFile(`${file}.ts`)
      ? '.js'
      : isFile(path.join(file, 'index.ts'))
        ? '/index.js'
        : null;
  if (suffix === null) throw new Error(`${specifier}: no file at ${file}`);
  const source = match.dir + rest + suffix;
  if (!sourceOf(source)) return match.placeholder + rest + suffix;
  const relative = path.posix.relative(
    path.posix.dirname(from),
    targetOf(source),
  );
  return relative.startsWith('.') ? relative : `./${relative}`;
};

/** Rewrites the local imports of the built item with `installedImport`. */
const rewriteImports = (outDir) => {
  const file = path.join(outDir, `${ITEM.name}.json`);
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const entry of json.files) {
    entry.content = entry.content.replace(
      IMPORT,
      (_, keyword, quote, specifier) =>
        `${keyword}${quote}${installedImport(specifier, entry.target)}${quote}`,
    );
    const left = entry.content.match(/['"]@\/[^'"]*['"]/);
    if (left) throw new Error(`${entry.target}: ${left[0]} is not rewritten`);
  }
  fs.writeFileSync(file, JSON.stringify(json, null, '\t'), 'utf8');
};

/** Writes `<dir>/registry.json` and `<dir>/r/`. */
const build = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  const registry = path.join(dir, 'registry.json');
  const out = path.join(dir, 'r');
  fs.writeFileSync(registry, JSON.stringify(registryJson(), null, 2) + '\n');
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(CLI, ['registry', 'build', registry, '--output', out], {
    cwd: PKG,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  rewriteImports(out);
};

/** `registry.json` and the files of `r/` below `dir`, relative to it. */
const outputs = (dir) => {
  const r = path.join(dir, 'r');
  const files = fs.existsSync(r)
    ? fs.readdirSync(r, { recursive: true }).map((file) => `r/${file}`)
    : [];
  return ['registry.json', ...files];
};

/** The outputs that differ between the committed ones and those in `dir`. */
const staleOutputs = (dir) =>
  [...new Set([...outputs(dir), ...outputs(PKG)])].sort().filter((file) => {
    const fresh = path.join(dir, file);
    const committed = path.join(PKG, file);
    return !(
      isFile(fresh) &&
      isFile(committed) &&
      fs.readFileSync(fresh).equals(fs.readFileSync(committed))
    );
  });

const outIndex = process.argv.indexOf('--out');
if (process.argv.includes('--check')) {
  const tmp = fs.mkdtempSync(
    path.join(os.tmpdir(), 'shadcn-table-svelte-registry-'),
  );
  let stale;
  try {
    build(tmp);
    stale = staleOutputs(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  if (stale.length) {
    console.error(
      `registry: out of date, run pnpm --filter shadcn-table-svelte registry:build\n${stale.map((file) => `  ${file}`).join('\n')}`,
    );
    process.exit(1);
  }
  console.log('registry: registry.json and r/ are fresh');
} else {
  build(outIndex > 0 ? path.resolve(process.argv[outIndex + 1]) : PKG);
  for (const item of registryJson().items) {
    console.log(
      `r/${item.name}.json: ${item.files.length} files, ${item.dependencies.length} dependencies, ${item.registryDependencies.length} registryDependencies`,
    );
  }
}
