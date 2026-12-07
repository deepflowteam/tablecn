import { getContext, setContext } from 'svelte';
import {
  type ST_RowData,
  type ST_TableInstance,
} from '@/components/ui/shadcn-table/types';

const key = Symbol('shadcn-table');

export const setSTContext = <TData extends ST_RowData>(
  table: ST_TableInstance<TData>,
) => setContext(key, table);

/** The table of the nearest `ShadcnTable`. */
export const getSTContext = <TData extends ST_RowData>() =>
  getContext<ST_TableInstance<TData>>(key);
