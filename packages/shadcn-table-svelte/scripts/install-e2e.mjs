#!/usr/bin/env node
/**
 * `pnpm install-e2e [sveltekit|vite] [--keep]`: installs the registry into a
 * fresh app the way a user does and checks that the app type-checks and
 * builds.
 *
 * The registry is built from the tree into a temp folder and served on a
 * local port, so the run tests the working tree, not the committed `r/`. Per
 * app (both without an argument), in the OS temp folder: create the app
 * (`sv create` for SvelteKit, `create-vite` with the svelte-ts template and
 * the `$lib` alias of the shadcn-svelte Vite guide), `shadcn-svelte init`,
 * `shadcn-svelte add <local url>/shadcn-table.json`, a page that renders
 * `ShadcnTable` with three rows, `svelte-check` (no errors) and `vite build`.
 * The SvelteKit app is also served with `vite preview` and its server
 * rendered page must hold the rows. `--keep` leaves the temp folders.
 */
import { spawn } from 'node:child_process';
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
const APPS = ['sveltekit', 'vite'];
const apps = args.filter((arg) => APPS.includes(arg));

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

/** Edits a tsconfig, which may hold comments. */
const editTsconfig = (file, edit) => {
  const { config } = ts.parseConfigFileTextToJson(
    file,
    fs.readFileSync(file, 'utf8'),
  );
  edit(config);
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
};

/** The page: the README usage with three rows. */
const page = (lib) => `<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '${lib}/components/ui/shadcn-table/index.js';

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
    fs.writeFileSync(path.join(app.app, app.page), page(app.lib));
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
  const url = `http://127.0.0.1:${server.address().port}/shadcn-table.json`;
  for (const name of apps.length ? apps : APPS) {
    try {
      await installApp(name, url);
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
  `\ninstall-e2e: ${results.join(', ')} (create, init, add, svelte-check, vite build)`,
);
process.exit(results.every((result) => result.endsWith('passed')) ? 0 : 1);
