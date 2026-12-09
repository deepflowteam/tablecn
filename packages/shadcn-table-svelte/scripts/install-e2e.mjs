#!/usr/bin/env node
/**
 * `pnpm install-e2e [sveltekit|vite|monorepo] [--ui <dir>] [--keep]`: installs
 * the registry the way a user does and checks that the result type-checks
 * and, for the apps, builds.
 *
 * The registry is built from the tree into a temp folder and served on a
 * local port, so the run tests the working tree, not the committed `r/`. Per
 * app (sveltekit and vite without an argument), in the OS temp folder: create
 * the app (`sv create` for SvelteKit, `create-vite` with the svelte-ts
 * template and the `$lib` alias of the shadcn-svelte Vite guide),
 * `shadcn-svelte init`, `shadcn-svelte add <local url>/tablecn.json`, a page
 * that renders `ShadcnTable` with three rows, `svelte-check` (no errors) and
 * `vite build`. The SvelteKit app is also served with `vite preview` and its
 * server rendered page must hold the rows. `--keep` leaves the temp folders.
 *
 * `monorepo` (also run without an argument when `--ui` is given) needs bun
 * and `--ui <dir>`: a shadcn-svelte UI package of a bun workspace, whose
 * aliases point at its own package name and whose `postui:add` script
 * post-processes what `add` writes. The package is only read: its
 * package.json (dependencies cut to what the copied files import and the
 * Svelte tooling), components.json, tsconfig, svelte.config.js, `scripts/`,
 * utils, hooks, stylesheet and existing parts are copied into a temp
 * workspace with the workspace packages it depends on and the workspace
 * `bun.lock`. There:
 * `bun install`, `svelte-kit sync`, `bun run add:ui -y <url>` with `n`
 * answered to every overwrite prompt, `bun run postui:add`, a consumer file
 * that imports the table through the components alias, then `svelte-check`.
 * It fails when `add` changed an existing part or the item's files or the
 * consumer have an error; errors elsewhere are listed, not counted.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const PKG = path.resolve(import.meta.dirname, '..');
const CLI = path.join(PKG, 'node_modules/.bin/shadcn-svelte');
const SV = 'sv@1.7.1';
const CREATE_VITE = 'create-vite@9.4.0';
const ROWS = ['Ada', 'Grace', 'Linus'];

const args = process.argv.slice(2);
const keep = args.includes('--keep');
const uiIndex = args.indexOf('--ui');
const uiSource = uiIndex >= 0 ? path.resolve(args[uiIndex + 1]) : null;
const APPS = ['sveltekit', 'vite', 'monorepo'];
const apps = args.filter((arg) => APPS.includes(arg));
const selected = apps.length
  ? apps
  : APPS.filter((name) => name !== 'monorepo' || uiSource);

// The apps get a user's shell environment, not the one pnpm sets for a script
// (its npm_config_* entries reach npm and create-vite).
const ENV = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('npm_')),
);

/** Runs a command with the output streamed; rejects on a non-zero exit. */
const run = (cmd, cmdArgs, cwd) =>
  new Promise((resolve, reject) => {
    console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env: ENV,
      stdio: ['ignore', 'inherit', 'inherit'],
    });
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${cmd} ${cmdArgs[0]} exited with ${code}`)),
    );
  });

/** Runs a command and resolves with its exit code and stdout. */
const capture = (cmd, cmdArgs, cwd) =>
  new Promise((resolve, reject) => {
    console.log(`\n$ ${cmd} ${cmdArgs.join(' ')}`);
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env: ENV,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let stdout = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout }));
  });

/** Edits a tsconfig, which may hold comments. */
const editTsconfig = (file, edit) => {
  const { config } = ts.parseConfigFileTextToJson(
    file,
    fs.readFileSync(file, 'utf8'),
  );
  edit(config);
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
};

/** The page: the README usage with three rows, the table from `components`. */
const page = (components) => `<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '${components}/tablecn/index.js';

  type Person = { city: string; firstName: string };

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
  ];

  let people = $state.raw<Person[]>([
${ROWS.map((name, i) => `    { city: 'City ${i}', firstName: '${name}' },`).join('\n')}
  ]);

  const table = createShadcnTable({
    columns,
    get data() {
      return people;
    },
    enableRowSelection: true,
  });
</script>

<ShadcnTable {table} />
`;

// The aliases are passed because init prompts for them. `--overwrite` (hidden
// in shadcn-svelte 1.8.2) skips the stylesheet prompt; vega is the style of the
// parts in src/components/ui.
const initArgs = ({ css, lib }) => [
  'init',
  '--overwrite',
  '--preset',
  'vega',
  '--base-color',
  'neutral',
  '--css',
  css,
  '--lib-alias',
  lib,
  '--utils-alias',
  `${lib}/utils`,
  '--components-alias',
  `${lib}/components`,
  '--ui-alias',
  `${lib}/components/ui`,
  '--hooks-alias',
  `${lib}/hooks`,
];

/**
 * Creates the app in `<dir>/app`: its folder, the CSS file and lib alias for
 * init, the page file and the svelte-check arguments.
 */
const create = {
  // SvelteKit 3 imports `src/lib` as `#lib`, a package.json subpath import.
  sveltekit: async (dir) => {
    await run(
      'npx',
      [
        '-y',
        SV,
        'create',
        'app',
        '--template',
        'minimal',
        '--types',
        'ts',
        '--add',
        'tailwindcss=plugins:none',
        '--install',
        'npm',
        '--no-dir-check',
      ],
      dir,
    );
    return {
      app: path.join(dir, 'app'),
      css: 'src/routes/layout.css',
      lib: '#lib',
      page: 'src/routes/+page.svelte',
      check: ['svelte-check', '--tsconfig', './tsconfig.json'],
    };
  },
  vite: async (dir) => {
    await run(
      'npx',
      [
        '-y',
        CREATE_VITE,
        'app',
        '--template',
        'svelte-ts',
        '--no-interactive',
        '--no-immediate',
      ],
      dir,
    );
    const app = path.join(dir, 'app');
    await run('npm', ['install', '--no-audit', '--no-fund'], app);
    await run(
      'npx',
      ['-y', SV, 'add', 'tailwindcss=plugins:none', '--no-install'],
      app,
    );
    for (const tsconfig of ['tsconfig.json', 'tsconfig.app.json']) {
      editTsconfig(path.join(app, tsconfig), (config) => {
        config.compilerOptions = {
          ...config.compilerOptions,
          paths: { $lib: ['./src/lib'], '$lib/*': ['./src/lib/*'] },
        };
      });
    }
    const viteConfig = path.join(app, 'vite.config.ts');
    fs.writeFileSync(
      viteConfig,
      `import path from 'node:path';\n${fs
        .readFileSync(viteConfig, 'utf8')
        .replace(
          'defineConfig({',
          "defineConfig({ resolve: { alias: { $lib: path.resolve('./src/lib') } },",
        )}`,
    );
    await run('npm', ['install', '--no-audit', '--no-fund'], app);
    return {
      app,
      css: 'src/app.css',
      lib: '$lib',
      page: 'src/App.svelte',
      check: ['svelte-check', '--tsconfig', './tsconfig.app.json'],
    };
  },
};

/** Serves the item JSON of `dir` on a free local port. */
const serve = (dir) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const file = path.join(
        dir,
        path.basename(new URL(req.url, 'http://x').pathname),
      );
      if (!fs.existsSync(file)) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });

const freePort = () =>
  new Promise((resolve) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

/** Serves the built SvelteKit app and returns the html of `/`. */
const previewHtml = async (app) => {
  const port = await freePort();
  const child = spawn(
    'npx',
    [
      'vite',
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: app, env: ENV, stdio: 'ignore', detached: true },
  );
  try {
    for (let i = 0; i < 60; i++) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/`);
        if (response.ok) return await response.text();
      } catch {
        // not up yet
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`vite preview did not answer on port ${port}`);
  } finally {
    process.kill(-child.pid, 'SIGTERM');
  }
};

const installApp = async (name, url) => {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), `shadcn-table-svelte-${name}-`),
  );
  console.log(`\n== ${name}: ${dir}`);
  try {
    const app = await create[name](dir);
    await run(CLI, initArgs(app), app.app);
    await run(CLI, ['add', '--yes', url], app.app);
    fs.writeFileSync(
      path.join(app.app, app.page),
      page(`${app.lib}/components`),
    );
    if (name === 'sveltekit') await run('npx', ['svelte-kit', 'sync'], app.app);
    await run('npx', app.check, app.app);
    await run('npx', ['vite', 'build'], app.app);
    if (name === 'sveltekit') {
      const html = await previewHtml(app.app);
      const missing = ROWS.filter((row) => !html.includes(row));
      if (missing.length) {
        throw new Error(`the server rendered page lacks ${missing.join(', ')}`);
      }
      console.log(`\nvite preview: the page renders ${ROWS.join(', ')}`);
    }
  } finally {
    if (keep) console.log(`kept ${dir}`);
    else fs.rmSync(dir, { recursive: true, force: true });
  }
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** The nearest folder above `dir` whose package.json has `workspaces`. */
const workspaceRoot = (dir) => {
  for (
    let up = path.dirname(dir);
    up !== path.dirname(up);
    up = path.dirname(up)
  ) {
    const file = path.join(up, 'package.json');
    if (fs.existsSync(file) && readJson(file).workspaces) return up;
  }
  throw new Error(`${dir} is in no workspace`);
};

/** The packages of a workspace by name, from its `<folder>/*` globs. */
const workspacePackages = (root) =>
  new Map(
    readJson(path.join(root, 'package.json'))
      .workspaces.filter((glob) => glob.endsWith('/*'))
      .flatMap((glob) => {
        const parent = path.join(root, glob.slice(0, -2));
        return fs.existsSync(parent)
          ? fs.readdirSync(parent).map((name) => path.join(parent, name))
          : [];
      })
      .filter((dir) => fs.existsSync(path.join(dir, 'package.json')))
      .map((dir) => [readJson(path.join(dir, 'package.json')).name, dir]),
  );

/** Copies a folder without its installs and generated files. */
const copyTree = (from, to) =>
  fs.cpSync(from, to, {
    recursive: true,
    filter: (file) =>
      !['node_modules', '.svelte-kit'].includes(path.basename(file)),
  });

/** Files below `dir`, recursive, relative to it. */
const filesBelow = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
          path.relative(dir, path.join(entry.parentPath, entry.name)),
        )
        .sort()
    : [];

const hashes = (dir) =>
  new Map(
    filesBelow(dir).map((file) => [
      file,
      crypto
        .createHash('sha1')
        .update(fs.readFileSync(path.join(dir, file)))
        .digest('hex'),
    ]),
  );

/** The npm packages the scripts and stylesheets of `files` import. */
const importedPackages = (files) => {
  const names = new Set();
  const pattern =
    /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+)(['"])([^'"./#$][^'"]*)\1/g;
  for (const file of files) {
    for (const [, , spec] of fs.readFileSync(file, 'utf8').matchAll(pattern)) {
      names.add(
        spec
          .split('/')
          .slice(0, spec.startsWith('@') ? 2 : 1)
          .join('/'),
      );
    }
  }
  return names;
};

/** The Svelte tooling the UI package needs to sync and check. */
const TOOLING = [
  '@sveltejs/kit',
  '@sveltejs/vite-plugin-svelte',
  '@types/node',
  'shadcn-svelte',
  'svelte',
  'svelte-check',
  'tailwindcss',
  'typescript',
];

/** The folder of `<package name>/<subpath>` through the package's exports. */
const exportedDir = (pkgJson, specifier) => {
  const subpath = `.${specifier.slice(pkgJson.name.length)}/`;
  const [key, target] =
    Object.entries(pkgJson.exports ?? {})
      .filter(
        ([key]) => key.endsWith('/*') && subpath.startsWith(key.slice(0, -1)),
      )
      .sort(([a], [b]) => b.length - a.length)[0] ?? [];
  if (!key) throw new Error(`${specifier} is not in the exports`);
  return path.posix
    .normalize(target.slice(0, -1) + subpath.slice(key.length - 1))
    .replace(/\/$/, '');
};

/** The version of `name` that node resolution finds from `dir`. */
const installedVersion = (dir, name) => {
  for (let up = dir; up !== path.dirname(up); up = path.dirname(up)) {
    const file = path.join(up, 'node_modules', name, 'package.json');
    if (fs.existsSync(file)) return { version: readJson(file).version, file };
  }
  return null;
};

/** `svelte-check --output machine` errors and warnings by file. */
const svelteCheck = async (dir) => {
  await run('bun', ['x', 'svelte-kit', 'sync'], dir);
  const { stdout } = await capture(
    'bun',
    [
      'x',
      'svelte-check',
      '--tsconfig',
      './tsconfig.json',
      '--output',
      'machine',
    ],
    dir,
  );
  const problems = [
    ...stdout.matchAll(/^\d+ (ERROR|WARNING) "([^"]+)" (\d+:\d+) "(.*)"$/gm),
  ].map(([, kind, file, at, message]) => ({ kind, file, at, message }));
  console.log(stdout.match(/^\d+ COMPLETED .*$/m)?.[0] ?? stdout.slice(-2000));
  return problems;
};

const countByFolder = (problems) => {
  const counts = new Map();
  for (const { file } of problems) {
    const folder = file.split('/').slice(0, 5).join('/');
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  return [...counts].map(([folder, n]) => `  ${n} in ${folder}`).join('\n');
};

/**
 * The monorepo scenario: a copy of the UI package `uiSource` in a temp bun
 * workspace, `add` through its own script, its `postui:add`, svelte-check.
 */
const installMonorepo = async (url) => {
  if (!uiSource) throw new Error('monorepo needs --ui <dir>');
  const sourceRoot = workspaceRoot(uiSource);
  const sourcePackages = workspacePackages(sourceRoot);
  const sourcePkg = readJson(path.join(uiSource, 'package.json'));
  const config = readJson(path.join(uiSource, 'components.json'));
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'shadcn-table-svelte-monorepo-'),
  );
  console.log(`\n== monorepo: ${dir} (a copy of ${uiSource})`);
  try {
    const rootPkg = readJson(path.join(sourceRoot, 'package.json'));
    fs.writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify(
        {
          name: rootPkg.name,
          private: true,
          workspaces: rootPkg.workspaces,
          trustedDependencies: rootPkg.trustedDependencies,
        },
        null,
        2,
      ) + '\n',
    );
    if (fs.existsSync(path.join(sourceRoot, 'bun.lock'))) {
      fs.copyFileSync(
        path.join(sourceRoot, 'bun.lock'),
        path.join(dir, 'bun.lock'),
      );
    }
    const workspaceDeps = Object.entries({
      ...sourcePkg.dependencies,
      ...sourcePkg.devDependencies,
    })
      .filter(([, spec]) => spec.startsWith('workspace:'))
      .map(([name]) => name);
    for (const name of workspaceDeps) {
      const from = sourcePackages.get(name);
      copyTree(from, path.join(dir, path.relative(sourceRoot, from)));
    }

    const ui = path.join(dir, path.relative(sourceRoot, uiSource));
    const partsRel = exportedDir(sourcePkg, config.aliases.ui);
    const utilsRel = `${exportedDir(sourcePkg, config.aliases.utils)}.ts`;
    for (const rel of [
      'components.json',
      'tsconfig.json',
      'svelte.config.js',
      'scripts',
      config.tailwind.css,
      utilsRel,
      partsRel,
      exportedDir(sourcePkg, config.aliases.hooks),
    ].filter((rel) => fs.existsSync(path.join(uiSource, rel)))) {
      copyTree(path.join(uiSource, rel), path.join(ui, rel));
    }
    const copied = filesBelow(ui)
      .filter((file) => /\.(svelte|ts|js|css)$/.test(file))
      .map((file) => path.join(ui, file));
    const imported = importedPackages(copied);
    const keepDeps = (deps = {}) =>
      Object.fromEntries(
        Object.entries(deps).filter(
          ([name, spec]) =>
            spec.startsWith('workspace:') ||
            imported.has(name) ||
            TOOLING.includes(name),
        ),
      );
    fs.writeFileSync(
      path.join(ui, 'package.json'),
      JSON.stringify(
        {
          name: sourcePkg.name,
          version: sourcePkg.version,
          type: sourcePkg.type,
          imports: sourcePkg.imports,
          exports: sourcePkg.exports,
          scripts: sourcePkg.scripts,
          dependencies: keepDeps(sourcePkg.dependencies),
          devDependencies: keepDeps(sourcePkg.devDependencies),
        },
        null,
        2,
      ) + '\n',
    );

    await run('bun', ['install'], dir);
    const parts = path.join(ui, partsRel);
    const before = hashes(parts);
    const baseline = await svelteCheck(ui);

    await run('sh', ['-c', `yes n | bun run add:ui -y ${url}`], ui);
    const after = hashes(parts);
    const changed = [...before.keys()].filter(
      (file) => after.get(file) !== before.get(file),
    );
    const added = [...after.keys()].filter((file) => !before.has(file));
    if (changed.length) {
      throw new Error(`add changed existing parts:\n  ${changed.join('\n  ')}`);
    }
    console.log(
      `\nadd kept the ${before.size} files of the existing parts` +
        (added.length ? `, added ${added.join(', ')}` : ''),
    );

    await run('bun', ['run', 'postui:add'], ui);
    const componentsRel = exportedDir(sourcePkg, config.aliases.components);
    const tablecn = path.join(ui, componentsRel, 'tablecn');
    for (const file of ['index.ts', 'date-picker/date-picker.svelte']) {
      if (!fs.existsSync(path.join(tablecn, file))) {
        throw new Error(`${path.relative(ui, tablecn)}/${file} is missing`);
      }
    }
    const index = fs.readFileSync(path.join(tablecn, 'index.ts'), 'utf8');
    if (!index.includes(`'${config.aliases.components}/tablecn/types.js'`)) {
      throw new Error(
        `index.ts does not import through ${config.aliases.components}`,
      );
    }
    const consumer = 'src/TablecnConsumer.svelte';
    fs.writeFileSync(path.join(ui, consumer), page(config.aliases.components));

    const problems = await svelteCheck(ui);
    const tablecnRel = path.relative(ui, tablecn);
    const ours = problems.filter(
      ({ file }) => file.startsWith(`${tablecnRel}/`) || file === consumer,
    );
    const others = problems.filter((problem) => !ours.includes(problem));
    const errors = (list) => list.filter(({ kind }) => kind === 'ERROR');
    const versions = Object.fromEntries(
      [
        'svelte',
        'bits-ui',
        '@tanstack/svelte-table',
        '@tanstack/table-core',
        'typescript',
      ].map((name) => [name, installedVersion(ui, name)?.version]),
    );
    const svelteTable = installedVersion(ui, '@tanstack/svelte-table');
    const tableCore = installedVersion(
      path.dirname(fs.realpathSync(svelteTable.file)),
      '@tanstack/table-core',
    );
    console.log(
      `\nversions from ${path.relative(dir, ui)}: ${Object.entries(versions)
        .map(([name, version]) => `${name} ${version}`)
        .join(
          ', ',
        )}; @tanstack/svelte-table resolves @tanstack/table-core ${tableCore?.version} (${path.relative(fs.realpathSync(dir), tableCore?.file ?? '')})`,
    );
    if (!tableCore?.version.startsWith('9.')) {
      throw new Error('@tanstack/svelte-table does not resolve table-core 9');
    }
    console.log(
      `\nsvelte-check before add: ${errors(baseline).length} errors\n${countByFolder(errors(baseline))}`,
    );
    console.log(
      `svelte-check after add and postui:add: ${errors(others).length} errors outside ${tablecnRel} and ${consumer}\n${countByFolder(errors(others))}`,
    );
    for (const { file, at, message } of errors(others)) {
      console.log(`  ${file}:${at} ${message}`);
    }
    console.log(
      `in ${tablecnRel} and ${consumer}: ${errors(ours).length} errors, ${ours.length - errors(ours).length} warnings`,
    );
    for (const { kind, file, at, message } of ours) {
      console.log(`  ${kind} ${file}:${at} ${message}`);
    }
    if (errors(ours).length) throw new Error('the installed item has errors');
  } finally {
    if (keep) console.log(`kept ${dir}`);
    else fs.rmSync(dir, { recursive: true, force: true });
  }
};

const registryDir = fs.mkdtempSync(
  path.join(os.tmpdir(), 'shadcn-table-svelte-r-'),
);
const results = [];
let server;
try {
  await run(
    'node',
    [path.join(PKG, 'scripts/registry.mjs'), '--out', registryDir],
    PKG,
  );
  server = await serve(path.join(registryDir, 'r'));
  const url = `http://127.0.0.1:${server.address().port}/tablecn.json`;
  for (const name of selected) {
    try {
      if (name === 'monorepo') await installMonorepo(url);
      else await installApp(name, url);
      results.push(`${name} passed`);
    } catch (error) {
      console.error(`\n${name}: ${error.message}`);
      results.push(`${name} failed`);
    }
  }
} finally {
  server?.close();
  fs.rmSync(registryDir, { recursive: true, force: true });
}
console.log(
  `\ninstall-e2e: ${results.join(', ')} (apps: create, init, add, svelte-check, vite build; monorepo: add, postui:add, svelte-check)`,
);
process.exit(results.every((result) => result.endsWith('passed')) ? 0 : 1);
