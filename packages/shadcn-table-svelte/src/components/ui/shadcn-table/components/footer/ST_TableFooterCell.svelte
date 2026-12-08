<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import {
    type ST_Header,
    type ST_Renderable,
    type ST_RowData,
    type TableCellProps,
  } from '@/components/ui/shadcn-table/types';
  import { cellKeyboardShortcuts } from '@/components/ui/shadcn-table/shared/utils/cell.utils';
  import {
    getCommonSRTCellStyles,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    footer,
    staticColumnIndex,
    ...rest
  }: TableCellProps & {
    footer: ST_Header<TData>;
    staticColumnIndex?: number;
  } = $props();

  const table = $derived(footer.table);
  const options = $derived(table.options);
  const column = $derived(footer.column);
  const columnDef = $derived(column.columnDef);

  const tableCellProps = $derived({
    ...parseFromValuesOrFunc(options.stTableFooterCellProps, { column, table }),
    ...parseFromValuesOrFunc(columnDef.stTableFooterCellProps, {
      column,
      table,
    }),
    ...rest,
  } as TableCellProps);

  const isColumnPinned = $derived(
    options.enableColumnPinning &&
      columnDef.columnDefType !== 'group' &&
      column.getIsPinned(),
  );
  const density = $derived(table.atoms.density.get());
  const commonCellStyles = $derived(
    getCommonSRTCellStyles({
      column,
      header: footer,
      table,
      tableCellProps,
    }),
  );
  const content = $derived(
    (parseFromValuesOrFunc(columnDef.Footer, { column, footer, table }) ??
      columnDef.footer ??
      null) as ST_Renderable,
  );

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLTableCellElement },
  ) => {
    tableCellProps.onkeydown?.(event);
    cellKeyboardShortcuts({ cellValue: columnDef.footer, event, table });
  };
</script>

<td
  colspan={footer.colSpan}
  data-index={staticColumnIndex}
  data-pinned={!!isColumnPinned || undefined}
  tabindex={options.enableKeyboardShortcuts ? 0 : undefined}
  {...tableCellProps}
  class={cn(
    'border-b align-top text-xs leading-5.25 font-bold text-muted-foreground',
    tableCellProps.align === 'center'
      ? 'text-center'
      : tableCellProps.align === 'right'
        ? 'flex-row-reverse text-end'
        : tableCellProps.align === 'left'
          ? 'text-start'
          : tableCellProps.align === 'justify'
            ? 'text-justify'
            : columnDef.columnDefType === 'group'
              ? 'text-center'
              : 'text-start',
    density === 'compact' ? 'p-2' : density === 'comfortable' ? 'p-4' : 'p-6',
    commonCellStyles.className,
  )}
  onkeydown={handleKeyDown}
  style={[styleToString(commonCellStyles.style), tableCellProps.style]
    .filter(Boolean)
    .join('; ')}
>
  {#if tableCellProps.children}
    {@render tableCellProps.children()}
  {:else if !footer.isPlaceholder}
    <ST_Render value={content} />
  {/if}
</td>
