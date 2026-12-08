import { renderComponent } from '@tanstack/svelte-table';
import ST_TableBodyRowGrabHandle from '@/components/ui/shadcn-table/components/body/ST_TableBodyRowGrabHandle.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowDragColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  return {
    Cell: ({ row, rowRef }) =>
      // `Row` is invariant in `TData`; the handle takes any row.
      renderComponent(ST_TableBodyRowGrabHandle, { row, rowRef } as never),
    ...defaultDisplayColumnProps({
      header: 'move',
      id: 'st-row-drag',
      size: 60,
      tableOptions,
    }),
  };
};
