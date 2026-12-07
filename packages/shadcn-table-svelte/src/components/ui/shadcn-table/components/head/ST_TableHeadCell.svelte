<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_FilterTextField from '@/components/ui/shadcn-table/components/inputs/ST_FilterTextField.svelte';
  import {
    type ST_Header,
    type ST_Renderable,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnLabel } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';
  import {
    getCommonSRTCellStyles,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    header,
    table,
  }: { header: ST_Header<TData>; table: ST_TableInstance<TData> } = $props();

  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);
  const styles = $derived(
    getCommonSRTCellStyles({ column, header, table, tableCellProps: {} }),
  );
  const content = $derived(
    columnDef.Header !== undefined
      ? (parseFromValuesOrFunc(columnDef.Header, {
          column,
          header,
          table,
        }) as ST_Renderable)
      : (columnDef.header as ST_Renderable),
  );
  const sorted = $derived(column.getIsSorted());
  const canSort = $derived(column.getCanSort());
  const showFilter = $derived(
    table.atoms.showColumnFilters.get() &&
      column.getCanFilter() &&
      columnDef.columnDefType === 'data',
  );
  const sortLabel = $derived(
    (sorted === 'asc'
      ? table.options.localization.sortedByColumnAsc
      : sorted === 'desc'
        ? table.options.localization.sortedByColumnDesc
        : column.getNextSortingOrder() === 'desc'
          ? table.options.localization.sortByColumnDesc
          : table.options.localization.sortByColumnAsc
    ).replace('{column}', getColumnLabel(column)),
  );
  const SortIcon = $derived(
    sorted === 'asc'
      ? table.options.icons.ArrowUpwardIcon
      : sorted === 'desc'
        ? table.options.icons.ArrowDownwardIcon
        : table.options.icons.SyncAltIcon,
  );
</script>

<th
  aria-sort={sorted === 'asc'
    ? 'ascending'
    : sorted === 'desc'
      ? 'descending'
      : undefined}
  class={cn(
    'px-3 py-2 text-left align-top text-sm font-medium',
    styles.className,
  )}
  colspan={header.colSpan}
  data-pinned={column.getIsPinned() || undefined}
  style={styleToString(styles.style)}
>
  {#if !header.isPlaceholder}
    <div class="flex w-full flex-col gap-1">
      <div class="flex items-center gap-1">
        {#if canSort}
          <button
            aria-label={sortLabel}
            class="inline-flex items-center gap-1 rounded-sm hover:text-foreground"
            onclick={column.getToggleSortingHandler()}
            type="button"
          >
            <ST_Render value={content} />
            <SortIcon
              class={cn('size-3.5', sorted ? 'opacity-100' : 'opacity-30')}
            />
          </button>
        {:else}
          <ST_Render value={content} />
        {/if}
      </div>
      {#if showFilter}
        <ST_FilterTextField {header} {table} />
      {/if}
    </div>
  {/if}
</th>
