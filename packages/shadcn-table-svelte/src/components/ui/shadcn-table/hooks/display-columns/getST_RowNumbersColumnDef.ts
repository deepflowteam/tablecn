import { renderComponent } from '@tanstack/svelte-table';
import ST_RowNumbersColumnCell from '@/components/ui/shadcn-table/hooks/display-columns/ST_RowNumbersColumnCell.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowNumbersColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  const { localization } = tableOptions;

  return {
    Cell: ({ row, staticRowIndex, table }) =>
      // `Row` is invariant in `TData`; the cell takes any row.
      renderComponent(ST_RowNumbersColumnCell, {
        row,
        staticRowIndex,
        table,
      } as never),
    Header: () => localization.rowNumber,
    ...defaultDisplayColumnProps({
      header: 'rowNumbers',
      id: 'st-row-numbers',
      size: 50,
      tableOptions,
    }),
  };
};
