<script lang="ts" generics="TData extends ST_RowData">
  import { type VirtualItem } from '@tanstack/svelte-virtual';
  import { cn } from '@/lib/utils';
  import { getIsRowSelected } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import { styleToString } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import { getPinnedStackOverflows } from '@/components/ui/shadcn-table/shared/utils/virtualization.utils';
  import ST_TableBodyCell from '@/components/ui/shadcn-table/components/body/ST_TableBodyCell.svelte';
  import ST_TableDetailPanel from '@/components/ui/shadcn-table/components/body/ST_TableDetailPanel.svelte';
  import {
    type ST_ColumnVirtualizer,
    type ST_RefObject,
    type ST_Row,
    type ST_RowData,
    type ST_TableInstance,
    type TableRowProps,
  } from '@/components/ui/shadcn-table/types';

  let {
    columnVirtualizer,
    measureElement,
    numRows,
    pinnedRowIds,
    row,
    staticRowIndex,
    stickyGridRow,
    stickyInsets,
    table,
    virtualRow,
    ...rest
  }: TableRowProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    measureElement?: (node: HTMLTableRowElement | null | undefined) => void;
    numRows?: number;
    /** The sticky pinned rows in the order the body shows them. */
    pinnedRowIds?: string[];
    row: ST_Row<TData>;
    staticRowIndex: number;
    /** The grid track ST_TableBody gives a sticky pinned virtual row. */
    stickyGridRow?: number;
    /** The heights of the sticky head and footer a sticky pinned row clears. */
    stickyInsets?: { bottom: number; top: number };
    table: ST_TableInstance<TData>;
    virtualRow?: VirtualItem;
  } = $props();

  const options = $derived(table.options);

  const tableRowProps = $derived.by(() => {
    const { hover = true, ...props } = {
      ...parseFromValuesOrFunc(options.stTableBodyRowProps, {
        row,
        staticRowIndex,
        table,
      }),
      ...rest,
    };
    return { hover, props };
  });

  const isRowSelected = $derived(getIsRowSelected({ row, table }));
  const striped = $derived(table.atoms.viewSettings.get().striped);
  const isRowPinned = $derived(!!options.enableRowPinning && !!row.getIsPinned());
  const isSticky = $derived(
    !!options.rowPinningDisplayMode?.includes('sticky') && isRowPinned,
  );
  // A sticky pinned virtual row sits in its own grid track instead of being
  // placed by offset, so it sticks like a row without virtualization.
  const isPlaced = $derived(!!virtualRow && !(isSticky && stickyGridRow));

  const rowStyle = $derived.by(() => {
    if (isPlaced) {
      return styleToString({
        top: 0,
        transform: `translateY(${virtualRow!.start}px)`,
      });
    }
    if (!isSticky || !pinnedRowIds) {
      return styleToString({ gridRow: stickyGridRow });
    }
    const density = table.atoms.density.get();
    const rowHeight =
      parseInt(
        /(?:^|;)\s*height:\s*([\d.]+)/.exec(
          String(tableRowProps.props.style ?? ''),
        )?.[1] ?? '',
        10,
      ) || (density === 'compact' ? 40 : density === 'comfortable' ? 48 : 56);
    // With more sticky pinned rows than the scrollport holds, the bottom
    // inset pulls a row up over the head. Dropping it keeps the row at its
    // flow position below the head, sticking at the top inset on scroll.
    const pinnedStackOverflows = getPinnedStackOverflows({
      pinnedCount: pinnedRowIds.length,
      rowHeight,
      table,
    });
    const topPinnedIndex = pinnedRowIds.indexOf(row.id);
    const bottomPinnedIndex = pinnedRowIds.length - 1 - topPinnedIndex;
    return styleToString({
      bottom: pinnedStackOverflows
        ? undefined
        : `${bottomPinnedIndex * rowHeight + (stickyInsets?.bottom ?? 0)}px`,
      gridRow: stickyGridRow,
      top: `${topPinnedIndex * rowHeight + (stickyInsets?.top ?? 0)}px`,
    });
  });

  const virtualColumns = $derived(columnVirtualizer?.virtualColumns);
  const virtualPaddingLeft = $derived(columnVirtualizer?.virtualPaddingLeft);
  const virtualPaddingRight = $derived(columnVirtualizer?.virtualPaddingRight);
  const cells = $derived.by(() => {
    const visibleCells = row.getVisibleCells();
    return virtualColumns
      ? virtualColumns.flatMap(({ index }) =>
          visibleCells[index]
            ? [{ cell: visibleCells[index], staticColumnIndex: index }]
            : [],
        )
      : visibleCells.map((cell, staticColumnIndex) => ({
          cell,
          staticColumnIndex,
        }));
  });

  const rowRef: ST_RefObject<HTMLTableRowElement | null> = { current: null };

  const handleDragEnter = () => {
    if (options.enableRowOrdering && table.atoms.draggingRow.get()) {
      table.setHoveredRow(row);
    }
  };

  // Measured once on mount; the virtualizer's ResizeObserver follows later
  // size changes.
  const attachRow = (node: HTMLTableRowElement) => {
    rowRef.current = node;
    measureElement?.(node);
    return () => {
      if (rowRef.current === node) rowRef.current = null;
    };
  };
</script>

<tr
  data-flip-row={row.id}
  data-index={options.renderDetailPanel ? staticRowIndex * 2 : staticRowIndex}
  data-pinned={isRowPinned || undefined}
  data-selected={isRowSelected || undefined}
  ondragenter={handleDragEnter}
  ondragover={(event) => event.preventDefault()}
  {...tableRowProps.props}
  {@attach attachRow}
  class={cn(
    'group/row box-border w-full',
    // Every cell, pinned ones included, inherits the row tint. Strongest
    // first: selection, pinning, stripe; hover beats the last two and a
    // selected row has none.
    isRowSelected
      ? 'bg-(--st-selected)'
      : isRowPinned
        ? 'bg-[color-mix(in_srgb,var(--primary)_10%,var(--background))]'
        : striped && staticRowIndex % 2 === 1
          ? 'bg-(--st-stripe)'
          : 'bg-background',
    tableRowProps.hover && !isRowSelected && 'hover:bg-(--st-hover)',
    options.layoutMode?.startsWith('grid') && 'flex',
    isPlaced ? 'absolute left-0' : isSticky ? 'sticky' : 'relative',
    isSticky ? 'z-2' : 'z-0',
    tableRowProps.props.class,
  )}
  style={[rowStyle, tableRowProps.props.style].filter(Boolean).join('; ') ||
    undefined}
>
  {#if virtualPaddingLeft}
    <td style="display: flex; width: {virtualPaddingLeft}px"></td>
  {/if}
  {#each cells as { cell, staticColumnIndex } (cell.id)}
    <ST_TableBodyCell
      {cell}
      {numRows}
      {rowRef}
      {staticColumnIndex}
      {staticRowIndex}
      {table}
    />
  {/each}
  {#if virtualPaddingRight}
    <td style="display: flex; width: {virtualPaddingRight}px"></td>
  {/if}
</tr>
{#if options.renderDetailPanel && !row.getIsGrouped()}
  <ST_TableDetailPanel {measureElement} {row} {staticRowIndex} {virtualRow} />
{/if}
