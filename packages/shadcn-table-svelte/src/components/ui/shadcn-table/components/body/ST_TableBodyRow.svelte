<script lang="ts" generics="TData extends ST_RowData">
  import { type VirtualItem } from '@tanstack/svelte-virtual';
  import { cn } from '@/lib/utils';
  import { getIsRowSelected } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import ST_TableBodyCell from '@/components/ui/shadcn-table/components/body/ST_TableBodyCell.svelte';
  import {
    type ST_Row,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let {
    measureElement,
    numRows,
    row,
    staticRowIndex,
    table,
    virtualRow,
  }: {
    measureElement?: (node: HTMLTableRowElement | null | undefined) => void;
    numRows?: number;
    row: ST_Row<TData>;
    staticRowIndex: number;
    table: ST_TableInstance<TData>;
    virtualRow?: VirtualItem;
  } = $props();

  const isRowSelected = $derived(getIsRowSelected({ row, table }));
  const striped = $derived(table.atoms.viewSettings.get().striped);

  // Measured once on mount; the virtualizer's ResizeObserver follows later
  // size changes, as a React callback ref would.
  const measure = (node: HTMLTableRowElement) => {
    measureElement?.(node);
  };
</script>

<tr
  {@attach measure}
  class={cn(
    'group/row box-border w-full',
    // Every cell, pinned ones included, inherits the row tint. Strongest
    // first: selection, stripe; hover beats the stripe.
    isRowSelected
      ? 'bg-(--st-selected)'
      : striped && staticRowIndex % 2 === 1
        ? 'bg-(--st-stripe)'
        : 'bg-background',
    !isRowSelected && 'hover:bg-(--st-hover)',
    table.options.layoutMode?.startsWith('grid') && 'flex',
    virtualRow ? 'absolute top-0 left-0' : 'relative',
  )}
  data-index={virtualRow ? virtualRow.index : staticRowIndex}
  data-selected={isRowSelected || undefined}
  style={virtualRow ? `transform: translateY(${virtualRow.start}px)` : undefined}
>
  {#each row.getVisibleCells() as cell (cell.id)}
    <ST_TableBodyCell {cell} {numRows} {staticRowIndex} {table} />
  {/each}
</tr>
