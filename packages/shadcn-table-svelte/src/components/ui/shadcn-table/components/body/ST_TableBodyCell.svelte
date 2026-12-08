<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import {
    type ST_Cell,
    type ST_Renderable,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import {
    getCommonSRTCellStyles,
    gridLineClassName,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';

  let {
    cell,
    numRows,
    staticRowIndex,
    table,
  }: {
    cell: ST_Cell<TData>;
    numRows?: number;
    staticRowIndex: number;
    table: ST_TableInstance<TData>;
  } = $props();

  const column = $derived(cell.column);
  const isGrid = $derived(!!table.options.layoutMode?.startsWith('grid'));
  const density = $derived(table.atoms.density.get());
  const viewSettings = $derived(table.atoms.viewSettings.get());
  const isDisplay = $derived(column.columnDef.columnDefType === 'display');
  const isColumnPinned = $derived(
    table.options.enableColumnPinning && !!column.getIsPinned(),
  );
  // By index, not :last-child: a virtualized body's last DOM row is not the
  // last row.
  const isLastRow = $derived(!!numRows && staticRowIndex === numRows - 1);
  // The guide is the header hairline's width and ends on the column edge, so
  // the two read as one line. `onEnd` leaves the cell's width until the drop,
  // so only `onChange` shows it.
  const showResizeGuide = $derived(
    table.atoms.columnResizing.get().isResizingColumn === column.id &&
      table.options.columnResizeMode === 'onChange',
  );

  const styles = $derived(
    getCommonSRTCellStyles({ column: cell.column, table, tableCellProps: {} }),
  );
  const renderedCellValue = $derived.by((): ST_Renderable => {
    const value = cell.getValue();
    return value == null ? '' : typeof value === 'number' ? value : String(value);
  });
  const content = $derived(
    cell.column.columnDef.Cell
      ? cell.column.columnDef.Cell({
          cell,
          column: cell.column,
          renderedCellValue,
          row: cell.row,
          staticRowIndex,
          table,
        })
      : renderedCellValue,
  );
</script>

<td
  class={cn(
    'content-center overflow-hidden text-sm -outline-offset-1',
    density === 'compact'
      ? 'h-10 px-2'
      : density === 'spacious'
        ? 'h-14 px-4'
        : 'h-12 px-3',
    viewSettings.wrapText
      ? 'py-1 wrap-break-word whitespace-normal'
      : 'truncate',
    // Wrapped text in a grid row shows in full: the density height becomes
    // the minimum.
    viewSettings.wrapText &&
      isGrid &&
      (density === 'compact'
        ? 'h-auto min-h-10'
        : density === 'spacious'
          ? 'h-auto min-h-14'
          : 'h-auto min-h-12'),
    gridLineClassName(viewSettings.gridLines, column.getIsLastColumn()),
    '[table[data-size-resetting]_&]:transition-[width,min-width] [table[data-size-resetting]_&]:duration-200 [table[data-size-resetting]_&]:ease-out motion-reduce:[table[data-size-resetting]_&]:transition-none',
    isLastRow && 'border-b-0',
    isDisplay ? 'justify-center px-0 text-center' : 'text-start',
    isGrid && 'items-center',
    styles.className,
  )}
  data-pinned={isColumnPinned || undefined}
  style={styleToString({
    ...styles.style,
    borderInlineEnd: showResizeGuide
      ? '1px solid var(--color-primary)'
      : undefined,
  })}
>
  <ST_Render value={content} />
</td>
