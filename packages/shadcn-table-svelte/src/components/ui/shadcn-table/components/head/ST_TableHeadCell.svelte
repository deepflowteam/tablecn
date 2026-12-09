<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import { cn } from '@/lib/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_TableHeadCellFilterContainer from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellFilterContainer.svelte';
  import ST_TableHeadCellFilterLabel from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellFilterLabel.svelte';
  import ST_TableHeadCellColumnActionsButton from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellColumnActionsButton.svelte';
  import ST_TableHeadCellGrabHandle, {
    getST_ColumnDragHandlers,
  } from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellGrabHandle.svelte';
  import ST_TableHeadCellLockedOverlay from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellLockedOverlay.svelte';
  import ST_TableHeadCellResizeHandle from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellResizeHandle.svelte';
  import ST_TableHeadCellSortLabel from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellSortLabel.svelte';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';
  import { prefersReducedMotion } from '@/components/ui/shadcn-table/hooks/useST_ColumnFlip.svelte';
  import {
    ST_TOUCH_HOLD_MS,
    useST_TouchDrag,
  } from '@/components/ui/shadcn-table/hooks/useST_TouchDrag.svelte';
  import {
    type ST_Header,
    type ST_Renderable,
    type ST_RowData,
    type TableCellProps,
  } from '@/components/ui/shadcn-table/types';
  import { cellKeyboardShortcuts } from '@/components/ui/shadcn-table/shared/utils/cell.utils';
  import {
    getCellPinning,
    getCommonSRTCellStyles,
    gridLineClassName,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    header,
    measureElement,
    staticColumnIndex,
    ...rest
  }: TableCellProps & {
    header: ST_Header<TData>;
    /** The column virtualizer's, which reads the width of the cell. */
    measureElement?: (node: HTMLTableCellElement | null | undefined) => void;
    staticColumnIndex?: number;
  } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);
  const columnDefType = $derived(columnDef.columnDefType);
  const isGrid = $derived(!!options.layoutMode?.startsWith('grid'));

  let menuOpen = $state(false);

  const tableCellProps = $derived({
    ...parseFromValuesOrFunc(options.stTableHeadCellProps, { column, table }),
    ...parseFromValuesOrFunc(columnDef.stTableHeadCellProps, {
      column,
      table,
    }),
    ...rest,
  } as TableCellProps);

  const showColumnActions = $derived(
    (options.enableColumnActions || columnDef.enableColumnActions) &&
      columnDef.enableColumnActions !== false &&
      columnDefType !== 'group',
  );
  const isColumnPinned = $derived(
    options.enableColumnPinning && getCellPinning({ column, header }),
  );
  const density = $derived(table.atoms.density.get());
  const viewSettings = $derived(table.atoms.viewSettings.get());
  const stickyHeader = $derived(
    table.atoms.isFullScreen.get() || viewSettings.stickyHeader,
  );
  const showSubheaderFilter = $derived(
    options.columnFilterDisplayMode === 'subheader' && column.getCanFilter(),
  );
  const showColumnFilters = $derived(table.atoms.showColumnFilters.get());
  const isLastColumn = $derived(
    header.headerGroup?.headers.at(-1)?.id === header.id,
  );
  const sorted = $derived(column.getIsSorted());

  const headerElement = $derived(
    (parseFromValuesOrFunc(columnDef.Header, { column, header, table }) ??
      columnDef.header) as ST_Renderable,
  );

  const commonCellStyles = $derived(
    getCommonSRTCellStyles({ column, header, table, tableCellProps }),
  );

  const tableHeadCellRef = {
    get current() {
      return table.refs.tableHeadCellRefs.current?.[column.id] ?? null;
    },
  };
  const dragHandlers = $derived(
    getST_ColumnDragHandlers(column, tableHeadCellRef),
  );

  // A leaf header: the one cell per column the column slide moves.
  const isLeaf = $derived(!header.isPlaceholder && !header.subHeaders.length);
  const canOrderColumn = $derived(
    options.enableColumnOrdering && columnDef.enableColumnOrdering !== false,
  );
  const canGroupColumn = $derived(
    options.enableGrouping && columnDef.enableGrouping !== false,
  );
  // Whether some state lets the cell drag; grouping by it can still stop it.
  const mayDrag = $derived(
    isLeaf &&
      columnDefType !== 'group' &&
      options.enableColumnDragging !== false &&
      columnDef.enableColumnDragging !== false &&
      !!(options.enableColumnDragging || canOrderColumn || canGroupColumn),
  );
  const canDrag = $derived(
    mayDrag &&
      !!(
        options.enableColumnDragging ||
        canOrderColumn ||
        (canGroupColumn && !table.atoms.grouping.get().includes(column.id))
      ),
  );
  const isLocked = $derived(
    columnDefType !== 'group' &&
      (options.enableColumnOrdering === false ||
        columnDef.enableColumnOrdering === false),
  );

  const draggingColumn = $derived(table.atoms.draggingColumn.get());
  const isDragging = $derived(draggingColumn?.id === column.id);
  // With the preview the dragged header sits in the gap with the drop
  // outline; reduced motion keeps the static feedback on both cells.
  const isPreview = $derived(!!draggingColumn && !prefersReducedMotion());
  const draggingBorders = $derived.by(() => {
    if (isPreview) return undefined;
    const hoveredColumn = table.atoms.hoveredColumn.get();
    const borderStyle = isDragging
      ? '1px dashed var(--color-muted-foreground)'
      : hoveredColumn?.id === column.id && hoveredColumn.id !== 'drop-zone'
        ? '2px dashed var(--color-primary)'
        : undefined;
    return borderStyle
      ? {
          borderLeft: borderStyle,
          borderRight: borderStyle,
          borderTop: borderStyle,
        }
      : undefined;
  });

  // A finger drags the cell after it rests on it, so a swipe still scrolls;
  // a column resize holding the same finger keeps it.
  const touchDrag = useST_TouchDrag({
    canStart: () => !table.atoms.columnResizing.get().isResizingColumn,
    delay: ST_TOUCH_HOLD_MS,
    enabled: () => mayDrag,
    getGhostSource: () => tableHeadCellRef.current,
    onEnd: (event, cancelled) => dragHandlers.onDragEnd(event, cancelled),
    onStart: (event) => dragHandlers.onDragStart(event),
  });

  const handlePointerDown = (
    event: PointerEvent & { currentTarget: EventTarget & HTMLTableCellElement },
  ) => {
    tableCellProps.onpointerdown?.(event);
    // A finger on a field or a slider keeps its own gesture.
    if (
      !(event.target as Element).closest(
        'input, select, textarea, [contenteditable="true"], [role="slider"], [data-slot="slider"]',
      )
    ) {
      touchDrag.onPointerDown(event);
    }
  };

  const alignClassName = $derived(
    tableCellProps.align === 'center' || columnDefType === 'group'
      ? 'justify-center text-center'
      : tableCellProps.align === 'right'
        ? 'flex-row-reverse text-end'
        : tableCellProps.align === 'left'
          ? 'text-start'
          : columnDefType === 'display'
            ? 'justify-center text-center'
            : 'text-start',
  );

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLTableCellElement },
  ) => {
    tableCellProps.onkeydown?.(event);
    cellKeyboardShortcuts({
      cellValue: columnDef.header,
      event,
      header,
      table,
    });
  };

  const attachCell = (node: HTMLTableCellElement) => {
    const { id } = column;
    const refs = table.refs.tableHeadCellRefs.current;
    refs[id] = node;
    return () => {
      if (refs[id] === node) delete refs[id];
    };
  };

  // Measured on mount and again when the column moves: the virtualizer keeps
  // the sizes by index, and its ResizeObserver follows size changes only. The
  // function is read untracked, as the virtualizer it comes from changes on
  // every scroll.
  const attachMeasure = (node: HTMLTableCellElement) => {
    void staticColumnIndex;
    if (columnDefType !== 'group') untrack(() => measureElement)?.(node);
  };
</script>

<th
  aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
  colspan={header.colSpan}
  data-can-sort={column.getCanSort() || undefined}
  data-flip-column={isLeaf ? column.id : undefined}
  data-flip-pinned={(isLeaf && !!isColumnPinned) || undefined}
  data-index={staticColumnIndex}
  data-pinned={!!isColumnPinned || undefined}
  data-sort={sorted || undefined}
  draggable={canDrag ? 'true' : undefined}
  ondragend={canDrag ? (event) => dragHandlers.onDragEnd(event) : undefined}
  ondragstart={canDrag
    ? (event) => dragHandlers.onDragStart(event)
    : undefined}
  scope="col"
  tabindex={options.enableKeyboardShortcuts ? 0 : undefined}
  {...tableCellProps}
  {@attach attachCell}
  {@attach attachMeasure}
  class={cn(
    'group/th overflow-visible border-b p-0 align-middle text-sm font-medium text-muted-foreground',
    !(showSubheaderFilter && showColumnFilters) && 'h-10',
    isGrid && 'flex-col',
    options.enableMultiSort && column.getCanSort() && 'select-none',
    stickyHeader && 'sticky top-0 z-2',
    (stickyHeader || isColumnPinned) && 'bg-background',
    commonCellStyles.className,
    isDragging ? 'opacity-50' : 'opacity-100',
    isDragging && isPreview && 'z-1',
    isDragging &&
      isPreview &&
      !isColumnPinned &&
      'relative outline-2 -outline-offset-2 outline-primary outline-dashed',
    canDrag && 'cursor-grab select-none active:cursor-grabbing',
    isLocked && !!draggingColumn && 'cursor-not-allowed',
    isLeaf &&
      !isColumnPinned &&
      '[table[data-flip-sliding]_&]:transition-[translate] [table[data-flip-sliding]_&]:duration-200 [table[data-flip-sliding]_&]:ease-out [table[data-flip-sliding]_&]:will-change-[translate]',
    '[table[data-size-resetting]_&]:transition-[width,min-width] [table[data-size-resetting]_&]:duration-200 [table[data-size-resetting]_&]:ease-out motion-reduce:[table[data-size-resetting]_&]:transition-none',
    gridLineClassName(viewSettings.gridLines, isLastColumn),
    'border-b',
  )}
  onkeydown={handleKeyDown}
  onpointerdown={canDrag ? handlePointerDown : tableCellProps.onpointerdown}
  style={[
    styleToString({ ...commonCellStyles.style, ...draggingBorders }),
    tableCellProps.style,
  ]
    .filter(Boolean)
    .join('; ')}
>
  {#if !header.isPlaceholder}
    {#if tableCellProps.children}
      {@render tableCellProps.children()}
    {:else}
      <!-- A display column's control shares its x with the body cell's, which
           has no padding. -->
      <div
        class={cn(
          'flex w-full min-w-0 items-center gap-1.5',
          showSubheaderFilter && showColumnFilters ? 'h-10' : 'h-full',
          columnDefType === 'display'
            ? 'p-0'
            : density === 'compact'
              ? 'px-2'
              : density === 'comfortable'
                ? 'px-3'
                : 'px-4',
          alignClassName,
        )}
      >
        {#if canDrag && options.showColumnDragHandle}
          <ST_TableHeadCellGrabHandle {column} {tableHeadCellRef} />
        {/if}
        <ST_ColumnIcon class="opacity-70" {column} />
        <!-- A plain text header is the second opener of the column menu; a
             custom `Header` render keeps its own content and events. -->
        {#if showColumnActions && !columnDef.Header}
          <button
            aria-label={options.localization.columnMenu.replace(
              '{column}',
              String(columnDef.header),
            )}
            class="min-w-0 cursor-[inherit] truncate text-start text-sm hover:text-foreground"
            onclick={() => (menuOpen = true)}
            type="button"
          >
            <ST_Render value={headerElement} />
          </button>
        {:else}
          <span class={cn('min-w-0', columnDefType === 'data' && 'truncate')}>
            <ST_Render value={headerElement} />
          </span>
        {/if}
        {#if column.getCanFilter()}
          <ST_TableHeadCellFilterLabel {header} />
        {/if}
        {#if column.getCanSort()}
          <ST_TableHeadCellSortLabel {header} />
        {/if}
        {#if showColumnActions}
          <ST_TableHeadCellColumnActionsButton bind:open={menuOpen} {header} />
        {/if}
      </div>
    {/if}
    {#if showSubheaderFilter}
      <ST_TableHeadCellFilterContainer {header} />
    {/if}
  {/if}
  {#if column.getCanResize()}
    <ST_TableHeadCellResizeHandle {header} />
  {/if}
  {#if isLocked}
    <ST_TableHeadCellLockedOverlay {column} dragActive={!!draggingColumn} />
  {/if}
</th>
