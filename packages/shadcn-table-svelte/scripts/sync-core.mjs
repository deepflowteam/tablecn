#!/usr/bin/env node
/**
 * `pnpm sync-core [--write [--merged]]`: brings the copied core (features/,
 * shared/, types.ts) up to date with the radix tree after an upstream change.
 *
 * Every copied file is the radix file with the React adapter specifiers
 * swapped for the Svelte ones, or a hand-adapted file. The first kind is
 * rewritten from radix; the second kind is reported with the radix diff since
 * the commit in `.core-sync`, to be merged by hand. `svelte-diff.json` lists
 * exactly the hand-adapted files. `--write` applies the rewrites, rewrites
 * that list and moves `.core-sync` to HEAD once nothing is left to merge;
 * `--merged` says the reported files are merged. Without `--write` the script
 * only reports and exits 1 when anything is out of date.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PKG = path.resolve(import.meta.dirname, '..');
const ROOT = path.resolve(PKG, '../..');
const RADIX_REL =
  'packages/shadcn-table/registry/radix/components/ui/shadcn-table';
const RADIX = path.join(ROOT, RADIX_REL);
const SVELTE = path.join(PKG, 'src/components/ui/shadcn-table');
const SYNC_FILE = path.join(PKG, '.core-sync');
const DIFF_FILE = path.join(PKG, 'svelte-diff.json');
const write = process.argv.includes('--write');
// The hand-adapted files are merged: record the sync although radix changed them.
const merged = process.argv.includes('--merged');

const SPECIFIERS = [
  ['@tanstack/react-table', '@tanstack/svelte-table'],
  ['@tanstack/react-virtual', '@tanstack/svelte-virtual'],
  ['@tanstack/react-store', '@tanstack/svelte-store'],
];
const toSvelte = (source) =>
  SPECIFIERS.reduce(
    (text, [from, to]) => text.replaceAll(`'${from}'`, `'${to}'`),
    source,
  );

const git = (...args) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

/** Files below `dir`, `/`-joined and relative to it. */
const walk = (dir, root = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    return entry.isDirectory()
      ? walk(p, root)
      : [path.relative(root, p).split(path.sep).join('/')];
  });

const coreFiles = [
  ...walk(path.join(RADIX, 'features')).map((f) => `features/${f}`),
  ...walk(path.join(RADIX, 'shared')).map((f) => `shared/${f}`),
  'types.ts',
].sort();

const base = fs.existsSync(SYNC_FILE)
  ? fs.readFileSync(SYNC_FILE, 'utf8').trim()
  : null;
const head = git('rev-parse', 'HEAD');

const rewritten = [];
const added = [];
const manual = [];
const handAdapted = [];
for (const rel of coreFiles) {
  const target = path.join(SVELTE, rel);
  const expected = toSvelte(fs.readFileSync(path.join(RADIX, rel), 'utf8'));
  if (!fs.existsSync(target)) {
    added.push(rel);
    if (write) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, expected);
    }
    continue;
  }
  const current = fs.readFileSync(target, 'utf8');
  if (current === expected) continue;
  // An adapter-only copy equals the radix file at the last sync, swapped.
  const atBase = base
    ? (() => {
        try {
          return toSvelte(git('show', `${base}:${RADIX_REL}/${rel}`) + '\n');
        } catch {
          return null;
        }
      })()
    : null;
  if (atBase !== null && current.trimEnd() === atBase.trimEnd()) {
    rewritten.push(rel);
    if (write) fs.writeFileSync(target, expected);
  } else {
    handAdapted.push(rel);
    if (
      base &&
      git('diff', '--name-only', base, 'HEAD', '--', `${RADIX_REL}/${rel}`)
    ) {
      manual.push(rel);
    }
  }
}
const removed = walk(SVELTE)
  .filter((f) => /^(features|shared)\//.test(f) || f === 'types.ts')
  .filter((f) => !coreFiles.includes(f));

const listed = fs.existsSync(DIFF_FILE)
  ? JSON.parse(fs.readFileSync(DIFF_FILE, 'utf8'))
  : [];
const unlisted = handAdapted.filter((f) => !listed.includes(f));
const stale = listed.filter((f) => !handAdapted.includes(f));
if (write && unlisted.length + stale.length) {
  fs.writeFileSync(DIFF_FILE, `${JSON.stringify(handAdapted, null, 2)}\n`);
}

const report = (label, files) => {
  if (!files.length) return;
  console.log(`${label}:`);
  for (const f of files) console.log(`  ${f}`);
};
report(write ? 'rewritten from radix' : 'adapter-only, out of date', rewritten);
report(write ? 'added from radix' : 'new in radix', added);
report('removed from radix, delete by hand', removed);
report(
  write
    ? 'added to svelte-diff.json'
    : 'hand-adapted, missing in svelte-diff.json',
  unlisted,
);
report(
  write
    ? 'removed from svelte-diff.json'
    : 'in svelte-diff.json, not hand-adapted',
  stale,
);
if (manual.length) {
  console.log(
    'hand-adapted, radix changed since the last sync; merge by hand:',
  );
  for (const f of manual) {
    console.log(
      `  ${f}: git diff ${base.slice(0, 8)} HEAD -- ${RADIX_REL}/${f}`,
    );
  }
}
if (!base)
  console.log(
    `no .core-sync yet: run with --write to record ${head.slice(0, 8)}`,
  );

const outOfDate =
  rewritten.length +
  added.length +
  removed.length +
  manual.length +
  unlisted.length +
  stale.length;
if (write) {
  const pending = (manual.length || removed.length) && !merged;
  if (!pending) fs.writeFileSync(SYNC_FILE, `${head}\n`);
  console.log(
    pending
      ? 'sync-core: merge the files above, then run --write --merged to record the sync'
      : `sync-core: core in sync with radix at ${head.slice(0, 8)}`,
  );
} else {
  console.log(
    outOfDate
      ? `sync-core: ${outOfDate} files out of date`
      : 'sync-core: core in sync with radix',
  );
  process.exit(outOfDate || !base ? 1 : 0);
}
