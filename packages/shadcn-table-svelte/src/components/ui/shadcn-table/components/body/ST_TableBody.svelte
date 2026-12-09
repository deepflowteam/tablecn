<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import { createVirtualizer, type Range } from '@tanstack/svelte-virtual';
  import * as Tooltip from '@/components/ui/tooltip';
  import { cn } from '@/lib/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_TableBodyRow from '@/components/ui/shadcn-table/components/body/ST_TableBodyRow.svelte';
  import {
    type ST_ColumnVirtualizer,
    type ST_RowData,
    type ST_TableInstance,
    type TableBodyProps,
  } from '@/components/ui/shadcn-table/types';
  import { getST_Rows } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import { useST_RowFlip } from '@/components/ui/shadcn-table/hooks/useST_RowFlip.svelte';
  import {
    extraIndexRangeExtractor,
    getPinnedStackOverflows,
  } from '@/components/ui/shadcn-table/shared/utils/virtualization.utils';

  let {
    columnVirtualizer,
    scrollElement,
    table,
    ...rest
  }: TableBodyProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    scrollElement: HTMLDivElement | null;
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const rows = $derived(getST_Rows(table));
  // The table instance is fixed for the component's life.
  // svelte-ignore state_referenced_locally
  useST_RowFlip(table, () => rows);

  const isGrid = $derived(!!options.layoutMode?.startsWith('grid'));
  const hasDetailPanel = $derived(!!options.renderDetailPanel);
  const isStickyPinning = $derived(
    !!options.rowPinningDisplayMode?.includes('sticky'),
  );

  const tableBodyProps = $derived({
    ...parseFromValuesOrFunc(options.stTableBodyProps, { table }),
    ...rest,
  });

  // The sticky stacking order: the pinned rows as the body shows them, the
  // rows kept from other pages included.
  const pinnedRowIds = $derived.by(() => {
    const rowPinning = table.atoms.rowPinning.get();
    if (!rowPinning.bottom?.length && !rowPinning.top?.length) return [];
    return rows.filter((row) => row.getIsPinned()).map((row) => row.id);
  });

  const topRows = $derived(
    !isStickyPinning && table.getIsSomeRowsPinned('top')
      ? table.getTopRows()
      : null,
  );
  const bottomRows = $derived(
    !isStickyPinning && table.getIsSomeRowsPinned('bottom')
      ? table.getBottomRows()
      : null,
  );

  // The head, footer and layout are measured through refs, which are set once
  // the table has mounted.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });
  // The head and the pinned rows take a density change with a transition, so
  // the sticky offsets are measured again once it has run.
  let settledDensity = $state(0);
  $effect(() => {
    void table.atoms.density.get();
    if (!options.enableRowPinning || !untrack(() => table.getIsSomeRowsPinned()))
      return;
    const timeout = setTimeout(() => (settledDensity += 1), 150);
    return () => clearTimeout(timeout);
  });
  const stickyHeights = $derived.by(() => {
    void settledDensity;
    const stickyHeader =
      table.atoms.viewSettings.get().stickyHeader ||
      table.atoms.isFullScreen.get();
    // The head and row heights follow these.
    void table.atoms.density.get();
    void table.atoms.showColumnFilters.get();
    if (!mounted) return { footer: 0, head: 0 };
    return {
      footer:
        (options.enableStickyFooter &&
          table.refs.tableFooterRef.current?.clientHeight) ||
        0,
      head: (stickyHeader && table.refs.tableHeadRef.current?.clientHeight) || 0,
    };
  });
  const stickyInsets = $derived({
    bottom: stickyHeights.footer ? stickyHeights.footer - 1 : 0,
    top: stickyHeights.head ? stickyHeights.head - 1 : 0,
  });

  const estimateRowHeight = () =>
    ({ comfortable: 48, compact: 40, spacious: 56 })[table.atoms.density.get()];

  // Virtualization is fixed at mount, as in the options.
  // svelte-ignore state_referenced_locally
  const virtualizer = options.enableRowVirtualization
    ? createVirtualizer<HTMLDivElement, HTMLTableRowElement>({
        count: 0,
        estimateSize: estimateRowHeight,
        getScrollElement: () => scrollElement,
        overscan: 4,
        ...parseFromValuesOrFunc(options.rowVirtualizerOptions, { table }),
      })
    : undefined;

  // Sticky pinned rows stay rendered wherever the scroll is, unless they
  // stack higher than the scroll container holds.
  const pinnedStackOverflows = $derived(
    !!virtualizer &&
      pinnedRowIds.length > 0 &&
      (void mounted,
      getPinnedStackOverflows({
        pinnedCount: pinnedRowIds.length,
        rowHeight: estimateRowHeight(),
        table,
      })),
  );
  const pinnedRowIndexes = $derived(
    !virtualizer ||
      !options.enableRowPinning ||
      !isStickyPinning ||
      pinnedStackOverflows ||
      !pinnedRowIds.length
      ? []
      : rows.flatMap((row, index) =>
          row.getIsPinned() ? [hasDetailPanel ? index * 2 : index] : [],
        ),
  );

  // The dragged row stays rendered outside the range, so its `dragend` fires.
  const draggingRowIndex = $derived.by(() => {
    const draggingRowId = virtualizer && table.atoms.draggingRow.get()?.id;
    return draggingRowId
      ? rows.findIndex((row) => row.id === draggingRowId)
      : undefined;
  });

  // The store is read untracked: `setOptions` makes it emit, which would
  // re-run this effect forever. With a detail panel every row takes two
  // virtual items, the row and its panel.
  $effect(() => {
    const count = hasDetailPanel ? rows.length * 2 : rows.length;
    const extraIndexes =
      draggingRowIndex === undefined
        ? pinnedRowIndexes
        : [draggingRowIndex, ...pinnedRowIndexes];
    const allExpanded = table.atoms.expanded.get() === true;
    if (!scrollElement) return;
    untrack(() => $virtualizer)?.setOptions({
      count,
      estimateSize: (index: number) =>
        hasDetailPanel && index % 2 === 1
          ? allExpanded
            ? 100
            : 0
          : estimateRowHeight(),
      rangeExtractor: (range: Range) =>
        extraIndexRangeExtractor(range, extraIndexes),
      ...parseFromValuesOrFunc(options.rowVirtualizerOptions, { table }),
    });
  });

  const virtualRows = $derived(
    $virtualizer
      ?.getVirtualItems()
      .filter((virtualRow) => !hasDetailPanel || virtualRow.index % 2 === 0)
      .map((virtualRow) => ({
        staticRowIndex: hasDetailPanel ? virtualRow.index / 2 : virtualRow.index,
        virtualRow,
      })),
  );

  // A sticky pinned virtual row leaves the absolute layout: it sits in its
  // own grid track at its offset in the list, so the browser keeps it stuck
  // between the head and the foot as it does a row without virtualization.
  // A stack higher than the scroll container keeps the absolute layout.
  const stickyPinnedTracks = $derived.by(() => {
    if (!virtualRows || !pinnedRowIndexes.length) return undefined;
    const gridRows = new Map<string, number>();
    const tracks: string[] = [];
    let end = 0;
    for (const { staticRowIndex, virtualRow } of virtualRows) {
      const row = rows[staticRowIndex];
      if (!row?.getIsPinned()) continue;
      tracks.push(`${Math.max(virtualRow.start - end, 0)}px`, 'auto');
      gridRows.set(row.id, tracks.length);
      end = Math.max(end, virtualRow.end);
    }
    return gridRows.size
      ? { gridRows, gridTemplateRows: tracks.join(' ') }
      : undefined;
  });

  // While the root waits for a stored view (`data-st-view-pending`), every
  // cell hides its content and shows a skeleton bar.
  const viewPendingClassName =
    "group-data-st-view-pending/st:[&_td]:text-transparent group-data-st-view-pending/st:[&_td>*]:invisible group-data-st-view-pending/st:[&_td]:before:absolute group-data-st-view-pending/st:[&_td]:before:inset-s-2 group-data-st-view-pending/st:[&_td]:before:top-1/2 group-data-st-view-pending/st:[&_td]:before:h-4 group-data-st-view-pending/st:[&_td]:before:w-3/5 group-data-st-view-pending/st:[&_td]:before:-translate-y-1/2 group-data-st-view-pending/st:[&_td]:before:rounded group-data-st-view-pending/st:[&_td]:before:bg-muted group-data-st-view-pending/st:[&_td]:before:content-['']";

  const bodyStyle = (style: string | false | undefined) =>
    [style, tableBodyProps.style].filter(Boolean).join('; ') || undefined;
</script>

<!-- The one open delay for every overflow tooltip in the body. -->
<Tooltip.Provider delayDuration={500}>
  {#if topRows}
    <tbody
      {...tableBodyProps}
      class={cn(viewPendingClassName, isGrid && 'grid', 'sticky z-1', tableBodyProps.class)}
      style={bodyStyle(`top: ${stickyHeights.head - 1}px`)}
    >
      {#each topRows as row, staticRowIndex (row.id)}
        <ST_TableBodyRow
          {columnVirtualizer}
          numRows={rows.length}
          {row}
          {staticRowIndex}
          {table}
        />
      {/each}
    </tbody>
  {/if}
  <!-- Start, not stretch: a stretched auto track grows the row it measures,
       which grows the body without end. -->
  <tbody
    {...tableBodyProps}
    class={cn(viewPendingClassName, isGrid && 'grid', 'relative', tableBodyProps.class)}
    style={bodyStyle(
      [
        $virtualizer && `height: ${$virtualizer.getTotalSize()}px`,
        stickyPinnedTracks &&
          `align-content: start; grid-template-rows: ${stickyPinnedTracks.gridTemplateRows}`,
      ]
        .filter(Boolean)
        .join('; '),
    )}
  >
    {#if tableBodyProps.children}
      {@render tableBodyProps.children()}
    {:else if !rows.length}
      <tr class={cn(isGrid && 'grid')}>
        <td
          class={cn(isGrid && 'grid')}
          colspan={table.getVisibleLeafColumns().length}
        >
          {#if options.renderEmptyRowsFallback}
            <ST_Render value={options.renderEmptyRowsFallback({ table })} />
          {:else}
            <p
              class="flex h-24 w-full items-center justify-center text-center text-muted-foreground"
              style="max-width: min(100vw, {(mounted &&
                table.refs.tableLayoutRef.current?.clientWidth) ||
                360}px)"
            >
              {table.atoms.globalFilter.get() ||
              table.atoms.columnFilters.get().length
                ? options.localization.noResultsFound
                : options.localization.noRecordsToDisplay}
            </p>
          {/if}
        </td>
      </tr>
    {:else if $virtualizer && virtualRows}
      {#each virtualRows as { staticRowIndex, virtualRow } (rows[staticRowIndex]?.id ?? virtualRow.key)}
        {#if rows[staticRowIndex]}
          <ST_TableBodyRow
            {columnVirtualizer}
            measureElement={$virtualizer.measureElement}
            numRows={rows.length}
            {pinnedRowIds}
            row={rows[staticRowIndex]}
            {staticRowIndex}
            stickyGridRow={stickyPinnedTracks?.gridRows.get(
              rows[staticRowIndex].id,
            )}
            {stickyInsets}
            {table}
            {virtualRow}
          />
        {/if}
      {/each}
    {:else}
      {#each rows as row, staticRowIndex (row.id)}
        <ST_TableBodyRow
          {columnVirtualizer}
          numRows={rows.length}
          {pinnedRowIds}
          {row}
          {staticRowIndex}
          {stickyInsets}
          {table}
        />
      {/each}
    {/if}
  </tbody>
  {#if bottomRows}
    <tbody
      {...tableBodyProps}
      class={cn(viewPendingClassName, isGrid && 'grid', 'sticky z-1', tableBodyProps.class)}
      style={bodyStyle(`bottom: ${stickyHeights.footer - 1}px`)}
    >
      {#each bottomRows as row, staticRowIndex (row.id)}
        <ST_TableBodyRow
          {columnVirtualizer}
          numRows={rows.length}
          {row}
          {staticRowIndex}
          {table}
        />
      {/each}
    </tbody>
  {/if}
</Tooltip.Provider>
