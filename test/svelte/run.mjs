import { defineTest } from '../lib/define.mjs';
import { run } from './test.mjs';

export default defineTest({
  name: 'svelte',
  paths: ['packages/shadcn-table-svelte/**', 'test/svelte/**'],
  run,
});
