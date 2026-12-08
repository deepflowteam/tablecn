import { renderComponent } from '@tanstack/svelte-table';
import ST_RowActionsColumnCell from '@/components/ui/shadcn-table/hooks/display-columns/ST_RowActionsColumnCell.svelte';
import ST_RowActionsColumnHeader from '@/components/ui/shadcn-table/hooks/display-columns/ST_RowActionsColumnHeader.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowActionsColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  const { localization, renderRowActions } = tableOptions;
  return {
    Cell: ({ cell, row, staticRowIndex }) =>
      // `Row` is invariant in `TData`; the cell takes any row.
      renderComponent(ST_RowActionsColumnCell, {
        cell,
        row,
        staticRowIndex,
      } as never),
    // The dots button's column labels itself for screen readers only; with
    // `renderRowActions` the label shows above the controls.
    Header: () =>
      renderRowActions
        ? localization.actions
        : renderComponent(ST_RowActionsColumnHeader, {
            label: localization.actions,
          }),
    ...defaultDisplayColumnProps({
      header: 'actions',
      id: 'st-row-actions',
      // Two icon buttons and their gap fit 96 px; the dots button alone 48.
      size: renderRowActions ? 96 : 48,
      tableOptions,
    }),
    // The column moves through the columns menu, unless the caller says not.
    enableColumnOrdering:
      tableOptions.displayColumnDefOptions?.['st-row-actions']
        ?.enableColumnOrdering ?? true,
  };
};
