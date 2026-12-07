// The core table is built once per mounted table, so plain `{ current }`
// objects set here live as long as the table and no `useRef` is needed.
import type {
  RowData,
  TableFeature,
  TableFeatures,
} from '@tanstack/svelte-table';
import type { ST_RefObject } from '@/components/ui/shadcn-table/types';

export interface ST_TableRefs {
  actionCellRef: ST_RefObject<HTMLTableCellElement | null>;
  bottomToolbarRef: ST_RefObject<HTMLDivElement | null>;
  editInputRefs: ST_RefObject<Record<string, HTMLInputElement>>;
  filterInputRefs: ST_RefObject<Record<string, HTMLInputElement>>;
  searchInputRef: ST_RefObject<HTMLInputElement | null>;
  tableContainerRef: ST_RefObject<HTMLDivElement | null>;
  tableFooterRef: ST_RefObject<HTMLTableSectionElement | null>;
  tableHeadCellRefs: ST_RefObject<Record<string, HTMLTableCellElement>>;
  tableHeadRef: ST_RefObject<HTMLTableSectionElement | null>;
  tableLayoutRef: ST_RefObject<HTMLDivElement | null>;
  tableRef: ST_RefObject<HTMLTableElement | null>;
  topToolbarRef: ST_RefObject<HTMLDivElement | null>;
}

export interface ST_Table_Refs {
  refs: ST_TableRefs;
}

declare module '@tanstack/svelte-table' {
  interface Plugins {
    stRefsFeature: TableFeature;
  }
  interface Table_FeatureMap<
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- declaration merging repeats the TanStack type parameters
    TFeatures extends TableFeatures,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- declaration merging repeats the TanStack type parameters
    TData extends RowData,
  > {
    stRefsFeature: ST_Table_Refs;
  }
}

export const stRefsFeature: TableFeature = {
  constructTableAPIs: (table) => {
    (table as unknown as ST_Table_Refs).refs = {
      actionCellRef: { current: null },
      bottomToolbarRef: { current: null },
      editInputRefs: { current: {} },
      filterInputRefs: { current: {} },
      searchInputRef: { current: null },
      tableContainerRef: { current: null },
      tableFooterRef: { current: null },
      tableHeadCellRefs: { current: {} },
      tableHeadRef: { current: null },
      tableLayoutRef: { current: null },
      tableRef: { current: null },
      topToolbarRef: { current: null },
    };
  },
};
