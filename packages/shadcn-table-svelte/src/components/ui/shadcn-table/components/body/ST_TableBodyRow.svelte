<script lang="ts" generics="TData extends ST_RowData">
  import { type VirtualItem } from '@tanstack/svelte-virtual';
  import { cn } from '@/lib/utils';
  import ST_TableBodyCell from '@/components/ui/shadcn-table/components/body/ST_TableBodyCell.svelte';
  import {
    type ST_Row,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let {
    measureElement,
    row,
    staticRowIndex,
    table,
    virtualRow,
  }: {
    measureElement?: (node: HTMLTableRowElement | null | undefined) => void;
    row: ST_Row<TData>;
    staticRowIndex: number;
    table: ST_TableInstance<TData>;
    virtualRow?: VirtualItem;
  } = $props();

  // Measured once on mount; the virtualizer's ResizeObserver follows later
  // size changes, as a React callback ref would.
  const measure = (node: HTMLTableRowElement) => {
    measureElement?.(node);
  };
</script>

<tr
  {@attach measure}
  class={cn(
    'w-full border-b transition-colors hover:bg-muted/50 data-[selected]:bg-muted',
    table.options.layoutMode?.startsWith('grid') && 'flex',
    virtualRow && 'absolute top-0 left-0',
  )}
  data-index={virtualRow ? virtualRow.index : staticRowIndex}
  data-selected={row.getIsSelected() || undefined}
  style={virtualRow ? `transform: translateY(${virtualRow.start}px)` : undefined}
>
  {#each row.getVisibleCells() as cell (cell.id)}
    <ST_TableBodyCell {cell} {staticRowIndex} {table} />
  {/each}
</tr>
