import { renderComponent } from '@tanstack/svelte-table';
import ST_TableBodyRowPinButton from '@/components/ui/shadcn-table/components/body/ST_TableBodyRowPinButton.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowPinningColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  return {
    Cell: ({ row }) =>
      // `Row` is invariant in `TData`; the button takes any row.
      renderComponent(ST_TableBodyRowPinButton, { row } as never),
    ...defaultDisplayColumnProps({
      header: 'pin',
      id: 'st-row-pin',
      size: 60,
      tableOptions,
    }),
  };
};
