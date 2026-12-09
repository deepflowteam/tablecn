#!/usr/bin/env node
/**
 * `pnpm registry:build`: writes `registry.json` from the source tree, then
 * `shadcn-svelte registry build` writes the item JSON into `r/`.
 * `pnpm registry:check`: builds into a temp folder and exits 1 when the
 * committed `registry.json` or `r/` differ from it. `--out <dir>` builds into
 * `<dir>` instead of the package (the install test serves that copy).
 *
 * Every file below an item's folder is in the item, so a new file is picked
 * up without an edit here. The npm `dependencies` and the
 * `registryDependencies` come from the imports of the item's files: a
 * package at the spec of this package.json, a shadcn-svelte part by its name,
 * another item of this registry as `local:<name>`, which the CLI resolves
 * next to the item that names it.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PKG = path.resolve(import.meta.dirname, '..');
const CLI = path.join(PKG, 'node_modules/.bin/shadcn-svelte');
const pkg = JSON.parse(fs.readFileSync(path.join(PKG, 'package.json'), 'utf8'));

/**
 * `root` is the folder the install type resolves to (`registry:ui` the ui
 * alias, `registry:component` the components alias); a file's target is its
 * path below it.
 */
const ITEMS = [
  {
    name: 'shadcn-table',
    type: 'registry:ui',
    root: 'src/components/ui',
    dir: 'src/components/ui/shadcn-table',
    title: 'Shadcn Table (Svelte)',
    description:
      'A fully featured data table on TanStack Table and shadcn-svelte, ported from material-react-table. Lucide icons.',
  },
  {
    name: 'date-picker',
    type: 'registry:component',
    root: 'src/components',
    dir: 'src/components/date-picker',
    title: 'Date picker',
    description:
      'A date, datetime and time picker over the browser inputs, with a calendar popup for dates and ranges. The table date filters use it.',
  },
];

// The CLI replaces the components alias before the ui alias, which would turn
// `@/components/ui/<part>` into `$COMPONENTS$/ui/<part>`; the components alias
// is left to `fullySpecified`.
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

/** The dependencies of one item, from the imports of its files. */
const dependenciesOf = (item, files) => {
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
        const target = ITEMS.find((other) =>
          `src/${local}/`.startsWith(`${other.dir}/`),
        );
        if (target === item) continue;
        if (target) {
          registry.add(`local:${target.name}`);
          continue;
        }
        const part = local.match(/^components\/ui\/([^/]+)$/)?.[1];
        if (part) registry.add(part);
        else problems.push(`${file}: ${spec} is in no item and no part`);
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

const registryJson = () => ({
  $schema: 'https://shadcn-svelte.com/schema/registry.json',
  name: 'shadcn-table-svelte',
  homepage: 'https://github.com/deepflowteam/tablecn',
  aliases: ALIASES,
  items: ITEMS.map((item) => {
    const files = walk(item.dir);
    return {
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      ...dependenciesOf(item, files),
      devDependencies: [],
      files: files.map((file) => ({
        path: file,
        type: item.type,
        target: path.posix.relative(item.root, file),
      })),
    };
  }),
});

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();

/**
 * A local import as the full path of its file with `.ts` as `.js`, the way the
 * shadcn-svelte parts import: a `#lib` subpath import (SvelteKit 3) resolves
 * no extension and no folder index.
 */
const fullySpecified = (specifier) => {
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
  return match.placeholder + rest + suffix;
};

/** Rewrites the local imports of the built items with `fullySpecified`. */
const rewriteImports = (outDir) => {
  for (const { name } of ITEMS) {
    const file = path.join(outDir, `${name}.json`);
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const entry of json.files) {
      entry.content = entry.content.replace(
        IMPORT,
        (_, keyword, quote, specifier) =>
          `${keyword}${quote}${fullySpecified(specifier)}${quote}`,
      );
      const left = entry.content.match(/['"]@\/[^'"]*['"]/);
      if (left) throw new Error(`${entry.target}: ${left[0]} is not rewritten`);
    }
    fs.writeFileSync(file, JSON.stringify(json, null, '\t'), 'utf8');
  }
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
