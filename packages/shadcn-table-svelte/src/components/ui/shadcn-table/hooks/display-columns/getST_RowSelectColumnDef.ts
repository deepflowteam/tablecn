import { renderComponent } from '@tanstack/svelte-table';
import ST_SelectCheckbox from '@/components/ui/shadcn-table/components/inputs/ST_SelectCheckbox.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowSelectColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  const { enableMultiRowSelection, enableSelectAll } = tableOptions;

  return {
    Cell: ({ row, staticRowIndex, table }) =>
      // `Row` is invariant in `TData`; the checkbox takes any row.
      renderComponent(ST_SelectCheckbox, {
        row,
        staticRowIndex,
        table,
      } as never),
    Header:
      enableSelectAll && enableMultiRowSelection
        ? ({ table }) => renderComponent(ST_SelectCheckbox, { table } as never)
        : undefined,
    ...defaultDisplayColumnProps({
      header: 'select',
      id: 'st-row-select',
      size: enableSelectAll ? 60 : 70,
      tableOptions,
    }),
  };
};
