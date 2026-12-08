<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import { createVirtualizer } from '@tanstack/svelte-virtual';
  import { cn } from '@/lib/utils';
  import ST_TableBodyRow from '@/components/ui/shadcn-table/components/body/ST_TableBodyRow.svelte';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getST_Rows } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    scrollElement,
    table,
  }: {
    scrollElement: HTMLDivElement | null;
    table: ST_TableInstance<TData>;
  } = $props();

  const rows = $derived(getST_Rows(table));
  const isGrid = $derived(!!table.options.layoutMode?.startsWith('grid'));

  // Virtualization is fixed at mount, as in the options.
  // svelte-ignore state_referenced_locally
  const virtualizer = table.options.enableRowVirtualization
    ? createVirtualizer<HTMLDivElement, HTMLTableRowElement>({
        count: 0,
        estimateSize: () =>
          ({ comfortable: 48, compact: 40, spacious: 56 })[
            table.atoms.density.get()
          ],
        getScrollElement: () => scrollElement,
        overscan: 4,
        ...parseFromValuesOrFunc(table.options.rowVirtualizerOptions, {
          table,
        }),
      })
    : undefined;

  // The store is read untracked: `setOptions` makes it emit, which would
  // re-run this effect forever.
  $effect(() => {
    const count = rows.length;
    if (scrollElement) untrack(() => $virtualizer)?.setOptions({ count });
  });
</script>

<tbody
  class={cn(isGrid && 'grid', virtualizer && 'relative')}
  style={$virtualizer ? `height: ${$virtualizer.getTotalSize()}px` : undefined}
>
  {#if $virtualizer}
    {#each $virtualizer.getVirtualItems() as virtualRow (rows[virtualRow.index]?.id ?? virtualRow.key)}
      {#if rows[virtualRow.index]}
        <ST_TableBodyRow
          measureElement={$virtualizer.measureElement}
          numRows={rows.length}
          row={rows[virtualRow.index]}
          staticRowIndex={virtualRow.index}
          {table}
          {virtualRow}
        />
      {/if}
    {/each}
  {:else}
    {#each rows as row, staticRowIndex (row.id)}
      <ST_TableBodyRow numRows={rows.length} {row} {staticRowIndex} {table} />
    {/each}
  {/if}
  {#if !rows.length}
    <tr class={cn(isGrid && 'flex')}>
      <td
        class="w-full py-8 text-center text-sm text-muted-foreground"
        colspan={table.getVisibleLeafColumns().length}
      >
        {table.atoms.globalFilter.get() || table.atoms.columnFilters.get().length
          ? table.options.localization.noResultsFound
          : table.options.localization.noRecordsToDisplay}
      </td>
    </tr>
  {/if}
</tbody>
