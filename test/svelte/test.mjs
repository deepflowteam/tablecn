// svelte: the Svelte port's `check` (svelte-check, warnings fail), `test`
// (the vitest browser tests, headless Chromium) and `registry:check` (the
// committed registry.json and r/ match a fresh build), in order, all of them
// before the exit. Summary `svelte-check clean, <n> browser tests, registry
// fresh`, the failing steps named on a failure.
import { run as exec, stripAnsi } from '../lib/exec.mjs';

const PKG = 'shadcn-table-svelte';

const STEPS = [
  { script: 'check', ok: () => 'svelte-check clean' },
  {
    script: 'test',
    ok: (output) =>
      `${output.match(/Tests\s+(\d+) passed/)?.[1] ?? 'all'} browser tests`,
  },
  { script: 'registry:check', ok: () => 'registry fresh' },
];

export const run = async (ctx) => {
  const parts = [];
  const errors = [];
  for (const { script, ok } of STEPS) {
    const { code, stdout, stderr } = await exec(
      'pnpm',
      ['--filter', PKG, script],
      { cwd: ctx.root, capture: true },
    );
    const output = stripAnsi(stdout + stderr);
    if (code === 0) {
      parts.push(ok(output));
    } else {
      parts.push(`${script} failed`);
      errors.push(`${PKG} ${script}: exit ${code}`);
    }
  }
  return {
    status: errors.length ? 'fail' : 'pass',
    summary: parts.join(', '),
    ...(errors.length ? { errors } : {}),
  };
};
