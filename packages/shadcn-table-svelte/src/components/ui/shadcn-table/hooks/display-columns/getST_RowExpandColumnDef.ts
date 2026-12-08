import { renderComponent } from '@tanstack/svelte-table';
import ST_RowExpandColumnCell from '@/components/ui/shadcn-table/hooks/display-columns/ST_RowExpandColumnCell.svelte';
import ST_RowExpandColumnHeader from '@/components/ui/shadcn-table/hooks/display-columns/ST_RowExpandColumnHeader.svelte';
import {
  type ST_ColumnDef,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_StatefulTableOptions,
} from '@/components/ui/shadcn-table/types';
import {
  getAllLeafColumnDefs,
  getColumnId,
} from '@/components/ui/shadcn-table/shared/utils/column.utils';
import { defaultDisplayColumnProps } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';

export const getST_RowExpandColumnDef = <TData extends ST_RowData>(
  tableOptions: ST_StatefulTableOptions<TData>,
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes> => {
  const {
    defaultColumn,
    enableExpandAll,
    groupedColumnMode,
    positionExpandColumn,
    renderDetailPanel,
    state: { grouping },
  } = tableOptions;

  const leafColumnDefs = getAllLeafColumnDefs(tableOptions.columns);

  // A display column centres its controls; with grouping the column is wide
  // (the grouped columns' widths under 'remove', room for the depth indent
  // otherwise), so its controls and labels sit at the start.
  const alignProps =
    positionExpandColumn === 'last'
      ? ({ align: 'right' } as const)
      : grouping?.length
        ? ({ align: 'left' } as const)
        : undefined;

  return {
    Cell: ({ cell, row, staticRowIndex }) =>
      // `Row` is invariant in `TData`; the cell takes any row.
      renderComponent(ST_RowExpandColumnCell, {
        cell,
        row,
        staticRowIndex,
      } as never),
    Header:
      enableExpandAll || groupedColumnMode === 'remove'
        ? ({ table }) =>
            renderComponent(ST_RowExpandColumnHeader, { table } as never)
        : undefined,
    stTableBodyCellProps: alignProps,
    stTableHeadCellProps: alignProps,
    ...defaultDisplayColumnProps({
      header: 'expand',
      id: 'st-row-expand',
      // Under 'remove' the grouped columns leave the table and their widths
      // move into this one.
      size:
        groupedColumnMode === 'remove'
          ? grouping?.length
            ? grouping.reduce(
                (sum, groupedColumnId) =>
                  sum +
                  (leafColumnDefs.find(
                    (columnDef) => getColumnId(columnDef) === groupedColumnId,
                  )?.size ??
                    defaultColumn?.size ??
                    180),
                0,
              )
            : (defaultColumn?.size ?? 180)
          : renderDetailPanel
            ? enableExpandAll
              ? 60
              : 70
            : 100,
      tableOptions,
    }),
  };
};
