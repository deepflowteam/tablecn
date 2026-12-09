import { getContext, setContext } from 'svelte';
import { type ST_Defaults } from '@/components/ui/shadcn-table/types';

const key = Symbol('shadcn-table-defaults');

export const setST_Defaults = (defaults: ST_Defaults) =>
  setContext(key, defaults);

/**
 * The defaults of the nearest `ST_DefaultsProvider`, `{}` outside one, so a
 * table behaves as without one. Call it during component init.
 */
export const getST_Defaults = (): ST_Defaults =>
  getContext<ST_Defaults | undefined>(key) ?? {};
