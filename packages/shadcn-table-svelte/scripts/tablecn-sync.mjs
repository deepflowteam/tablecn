#!/usr/bin/env node
/**
 * Installs or updates tablecn in a shadcn-svelte project. Copy it into the
 * project and run it from the folder that holds `components.json`:
 *
 *   curl -fsSL https://raw.githubusercontent.com/deepflowteam/tablecn/master/packages/shadcn-table-svelte/scripts/tablecn-sync.mjs -o scripts/tablecn.mjs
 *   node scripts/tablecn.mjs [ref]        # or bun scripts/tablecn.mjs [ref]
 *
 * - ref: a branch, tag or commit of deepflowteam/tablecn (default master).
 *   The commit installed is written to `tablecn/.version`.
 * - The `tablecn` folder below the components alias is deleted and written
 *   again, so a file removed upstream does not linger. Keep your own
 *   extensions outside it.
 * - The registry placeholders (`$UI$`, `$UTILS$`, ...) become the aliases of
 *   `components.json`.
 * - Only missing shadcn-svelte parts are added (`shadcn-svelte add`); parts
 *   you have are left alone.
 * - npm packages are added when missing or raised when installed below the
 *   version the table needs, with the project's package manager; a newer
 *   version you have is left alone.
 * - The stylesheet of `components.json` gets an `@source` line for the
 *   table's `.ts` files once, because they hold Tailwind classes.
 *
 * Options: `--dir <path>` sets the components folder when the alias cannot
 * be resolved; `--registry <url|file>` reads the item from elsewhere (tests).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'deepflowteam/tablecn';
const ITEM_PATH = 'packages/shadcn-table-svelte/r/tablecn.json';
const cwd = process.cwd();

const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
if (args.includes('--help') || args.includes('-h')) {
  console.log(
    'usage: tablecn [ref] [--dir <components folder>] [--registry <url|file>]',
  );
  process.exit(0);
}
const dirOption = option('--dir');
const registryOption = option('--registry');
const ref = args[0] ?? 'master';

const fail = (message) => {
  console.error(`tablecn: ${message}`);
  process.exit(1);
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const configFile = path.join(cwd, 'components.json');
if (!fs.existsSync(configFile))
  fail('no components.json here: run it from your shadcn-svelte project');
const config = readJson(configFile);
const aliases = config.aliases ?? {};
const pkgFile = path.join(cwd, 'package.json');
const pkg = fs.existsSync(pkgFile) ? readJson(pkgFile) : {};

/** The folder `<prefix><rest>` maps to through an exports/imports map. */
const throughMap = (map, prefix, rest) => {
  if (!map) return null;
  const want = `${prefix}${rest}/`;
  for (const [key, value] of Object.entries(map)) {
    const targets = [value].flat();
    const target = targets
      .map((t) => (typeof t === 'string' ? t : t?.default))
      .find((t) => typeof t === 'string' && t.includes('*'));
    if (!key.includes('*') || !target) continue;
    const keyPrefix = key.split('*')[0];
    if (!want.startsWith(keyPrefix)) continue;
    return path.join(cwd, target.split('*')[0], want.slice(keyPrefix.length));
  }
  return null;
};

/**
 * The folder an import alias points to: `$lib/...` is `src/lib/...` (the
 * SvelteKit default); `#...` goes through the `imports` map of package.json
 * (SvelteKit 3); a self reference `<package name>/<sub>` goes through its
 * `exports` map (a workspace UI package).
 */
const aliasDir = (alias) => {
  if (!alias) return null;
  if (alias === '$lib' || alias.startsWith('$lib/'))
    return path.join(cwd, 'src/lib', alias.slice('$lib'.length));
  if (alias.startsWith('#'))
    return (
      throughMap(pkg.imports, '#', alias.slice(1)) ??
      (alias === '#lib' || alias.startsWith('#lib/')
        ? path.join(cwd, 'src/lib', alias.slice('#lib'.length))
        : null)
    );
  if (pkg.name && alias.startsWith(`${pkg.name}/`))
    return throughMap(pkg.exports, './', alias.slice(pkg.name.length + 1));
  return null;
};

const componentsDir = dirOption
  ? path.resolve(cwd, dirOption)
  : aliasDir(aliases.components);
if (!componentsDir)
  fail(
    `cannot resolve the components alias "${aliases.components}"; pass --dir <folder>`,
  );
const uiDir = aliasDir(aliases.ui) ?? path.join(componentsDir, 'ui');

const fetchJson = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'tablecn-sync' } });
  if (!res.ok) fail(`${url}: HTTP ${res.status}`);
  return res.json();
};

let item;
let version;
if (registryOption) {
  item = /^https?:/.test(registryOption)
    ? await fetchJson(registryOption)
    : readJson(path.resolve(cwd, registryOption));
  version = registryOption;
} else {
  const { sha } = await fetchJson(
    `https://api.github.com/repos/${REPO}/commits/${ref}`,
  );
  item = await fetchJson(
    `https://raw.githubusercontent.com/${REPO}/${sha}/${ITEM_PATH}`,
  );
  version = `${REPO}@${sha}`;
}

// 1. Files: the folder is written from scratch.
const placeholders = Object.entries(aliases).map(([name, alias]) => [
  `$${name.toUpperCase()}$`,
  alias,
]);
const withAliases = (content) =>
  placeholders.reduce(
    (text, [placeholder, alias]) => text.replaceAll(placeholder, alias),
    content,
  );
const root = item.files[0].target.split('/')[0];
const rootDir = path.join(componentsDir, root);
fs.rmSync(rootDir, { recursive: true, force: true });
for (const file of item.files) {
  const target = path.join(componentsDir, file.target);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, withAliases(file.content));
}
fs.writeFileSync(path.join(rootDir, '.version'), `${version}\n`);
console.log(
  `tablecn: ${item.files.length} files from ${version} in ${path.relative(cwd, rootDir)}`,
);

// The package manager of the nearest lockfile, up to the workspace root.
const packageManager = (() => {
  for (let dir = cwd; ; dir = path.dirname(dir)) {
    const has = (file) => fs.existsSync(path.join(dir, file));
    if (has('bun.lock') || has('bun.lockb')) return ['bun', 'add', 'bunx'];
    if (has('pnpm-lock.yaml')) return ['pnpm', 'add', 'pnpm dlx'];
    if (has('yarn.lock')) return ['yarn', 'add', 'yarn dlx'];
    if (has('package-lock.json')) return ['npm', 'install', 'npx'];
    if (path.dirname(dir) === dir) return ['npm', 'install', 'npx'];
  }
})();
const run = (command) => {
  console.log(`$ ${command.join(' ')}`);
  const [cmd, ...rest] = command.join(' ').split(' ');
  const result = spawnSync(cmd, rest, { cwd, stdio: 'inherit', shell: false });
  if (result.status !== 0)
    fail(`${command.join(' ')} exited with ${result.status}`);
};

// 2. Missing shadcn-svelte parts only.
const missingParts = (item.registryDependencies ?? []).filter(
  (part) => !fs.existsSync(path.join(uiDir, part)),
);
if (missingParts.length)
  run([
    packageManager[2],
    'shadcn-svelte@latest',
    'add',
    '-y',
    ...missingParts,
  ]);

// 3. npm packages that are missing, or installed below the version the
// table needs; any newer version you have is kept.
const have = {
  ...pkg.dependencies,
  ...pkg.devDependencies,
  ...pkg.peerDependencies,
};
const nameOf = (dep) => {
  const at = dep.lastIndexOf('@');
  return at > 0 ? dep.slice(0, at) : dep;
};
const versionOf = (range) =>
  (range?.match(/(\d+)\.(\d+)\.(\d+)/) ?? []).slice(1).map(Number);
const below = (a, b) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
};
/** The version installed for `name`, from the nearest node_modules. */
const installedVersion = (name) => {
  for (let dir = cwd; ; dir = path.dirname(dir)) {
    const file = path.join(dir, 'node_modules', name, 'package.json');
    if (fs.existsSync(file)) return readJson(file).version;
    if (path.dirname(dir) === dir) return null;
  }
};
const neededDeps = (item.dependencies ?? []).filter((dep) => {
  const name = nameOf(dep);
  if (!have[name]) return true;
  const need = versionOf(dep.slice(name.length + 1));
  const got = versionOf(installedVersion(name) ?? have[name]);
  return need.length === 3 && got.length === 3 && below(got, need);
});
if (neededDeps.length)
  run([packageManager[0], packageManager[1], ...neededDeps]);

// 4. Tailwind must scan the table's .ts files.
const css = config.tailwind?.css && path.join(cwd, config.tailwind.css);
let sourceAdded = false;
if (css && fs.existsSync(css)) {
  const text = fs.readFileSync(css, 'utf8');
  let rel = path.relative(path.dirname(css), rootDir).split(path.sep).join('/');
  if (!rel.startsWith('.')) rel = `./${rel}`;
  const line = `@source "${rel}/**/*.ts";`;
  if (!text.includes(`${rel}/**/*.ts`)) {
    const lines = text.split('\n');
    const last = lines.findLastIndex((l) =>
      /^@(import|source|plugin)\b/.test(l),
    );
    lines.splice(last + 1, 0, line);
    fs.writeFileSync(css, lines.join('\n'));
    sourceAdded = true;
  }
}

console.log(
  [
    'tablecn: done',
    missingParts.length && `parts added: ${missingParts.join(' ')}`,
    neededDeps.length && `packages added or raised: ${neededDeps.join(' ')}`,
    sourceAdded && `@source added to ${config.tailwind.css}`,
  ]
    .filter(Boolean)
    .join(', '),
);
