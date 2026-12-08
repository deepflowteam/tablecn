<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  /**
   * The static sort arrow of a sorted header; renders nothing while the column
   * is unsorted. Sorting happens from the column menu or the sort editor.
   */
  let {
    class: className,
    header,
  }: { class?: string; header: ST_Header<TData> } = $props();

  const options = $derived(header.table.options);
  const sorting = $derived(header.table.atoms.sorting.get());
  const sorted = $derived(header.column.getIsSorted());
  const sortIndex = $derived(header.column.getSortIndex());
  const Icon = $derived(
    sorted === 'asc'
      ? options.icons.ArrowUpwardIcon
      : options.icons.ArrowDownwardIcon,
  );
</script>

{#if sorted}
  <span
    aria-label={sorted === 'asc'
      ? options.localization.sortedAscending
      : options.localization.sortedDescending}
    class={cn(
      'flex shrink-0 items-center gap-0.5 text-muted-foreground/80',
      className,
    )}
    role="img"
  >
    <Icon aria-hidden class="size-3" />
    {#if options.showSortIndex && sorting.length > 1 && sortIndex >= 0}
      <span class="text-xs leading-none font-medium tabular-nums">
        {sortIndex + 1}
      </span>
    {/if}
  </span>
{/if}
