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
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';

  let {
    cell,
    staticRowIndex,
    table,
  }: {
    cell: ST_Cell<TData>;
    staticRowIndex: number;
    table: ST_TableInstance<TData>;
  } = $props();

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
  class={cn('items-center overflow-hidden px-3 py-2 text-sm', styles.className)}
  style={styleToString(styles.style)}
>
  <ST_Render value={content} />
</td>
