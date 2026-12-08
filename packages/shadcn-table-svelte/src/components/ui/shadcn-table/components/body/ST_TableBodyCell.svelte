<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import { Skeleton } from '@/components/ui/skeleton';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_OverflowText from '@/components/ui/shadcn-table/components/body/ST_OverflowText.svelte';
  import ST_TableBodyCellValue from '@/components/ui/shadcn-table/components/body/ST_TableBodyCellValue.svelte';
  import ST_CopyButton from '@/components/ui/shadcn-table/components/buttons/ST_CopyButton.svelte';
  import ST_EditCellTextField from '@/components/ui/shadcn-table/components/inputs/ST_EditCellTextField.svelte';
  import {
    type ST_Cell,
    type ST_RefObject,
    type ST_Renderable,
    type ST_RowData,
    type ST_TableInstance,
    type TableCellProps,
  } from '@/components/ui/shadcn-table/types';
  import {
    cellKeyboardShortcuts,
    isCellEditable,
    openEditingCell,
  } from '@/components/ui/shadcn-table/shared/utils/cell.utils';
  import {
    getST_ColumnDropTargetProps,
    lockedCellClassName,
  } from '@/components/ui/shadcn-table/shared/utils/drag.utils';
  import {
    getCommonSRTCellStyles,
    gridLineClassName,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  /** Display columns that keep their control on a grouped row. */
  const GROUPED_ROW_DISPLAY_COLUMN_IDS = [
    'st-row-expand',
    'st-row-numbers',
    'st-row-select',
  ];

  let {
    cell,
    numRows,
    rowRef,
    staticColumnIndex,
    staticRowIndex,
    table,
    ...rest
  }: TableCellProps & {
    cell: ST_Cell<TData>;
    numRows?: number;
    rowRef?: ST_RefObject<HTMLTableRowElement | null>;
    staticColumnIndex?: number;
    staticRowIndex: number;
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const column = $derived(cell.column);
  const row = $derived(cell.row);
  const columnDef = $derived(column.columnDef);
  const args = $derived({ cell, column, row, table });
  const isGrid = $derived(!!options.layoutMode?.startsWith('grid'));
  const density = $derived(table.atoms.density.get());
  const viewSettings = $derived(table.atoms.viewSettings.get());
  const isDisplay = $derived(columnDef.columnDefType === 'display');
  const isColumnPinned = $derived(
    options.enableColumnPinning && !!column.getIsPinned(),
  );
  // By index, not :last-child: a virtualized body's last DOM row is not the
  // last row.
  const isLastRow = $derived(!!numRows && staticRowIndex === numRows - 1);
  // The guide is the header hairline's width and ends on the column edge, so
  // the two read as one line. `onEnd` leaves the cell's width until the drop,
  // so only `onChange` shows it.
  const showResizeGuide = $derived(
    table.atoms.columnResizing.get().isResizingColumn === column.id &&
      options.columnResizeMode === 'onChange',
  );

  const tableCellProps = $derived.by(() => {
    const { children, ...props } = {
      ...parseFromValuesOrFunc(options.stTableBodyCellProps, args),
      ...parseFromValuesOrFunc(columnDef.stTableBodyCellProps, args),
      ...rest,
    } as TableCellProps;
    return { children, props };
  });
  const align = $derived(tableCellProps.props.align);

  const styles = $derived(
    getCommonSRTCellStyles({
      column,
      table,
      tableCellProps: tableCellProps.props,
    }),
  );

  // Skeleton rows hold placeholder data, so their value is never read.
  const isSkeleton = $derived.by(() => {
    const showSkeletons = table.atoms.showSkeletons.get();
    return (
      showSkeletons !== false && !!(table.atoms.isLoading.get() || showSkeletons)
    );
  });
  const skeletonProps = $derived(
    parseFromValuesOrFunc(options.stSkeletonProps, args),
  );
  // Stepped by the row index, so the server and the client agree.
  const skeletonWidth = $derived.by(() => {
    const size = column.getSize();
    return isDisplay
      ? size / 2
      : Math.round(
          size / 3 + (((row.index * 37) % 67) / 100) * (size - size / 3),
        );
  });

  const showClickToCopyButton = $derived.by(() => {
    const columnCopy = parseFromValuesOrFunc(columnDef.enableClickToCopy, cell);
    return (
      (parseFromValuesOrFunc(options.enableClickToCopy, cell) === true ||
        columnCopy === true) &&
      columnCopy !== 'context-menu' &&
      columnCopy !== false
    );
  });

  const isRightClickable = $derived(
    !!parseFromValuesOrFunc(options.enableCellActions, cell),
  );
  const isActionCell = $derived(table.atoms.actionCell.get()?.id === cell.id);

  const isEditable = $derived(!!isCellEditable({ cell, table }));
  const isEditing = $derived(
    isEditable &&
      !['custom', 'modal'].includes(options.editDisplayMode ?? '') &&
      (options.editDisplayMode === 'table' ||
        table.atoms.editingRow.get()?.id === row.id ||
        table.atoms.editingCell.get()?.id === cell.id) &&
      !row.getIsGrouped(),
  );
  const isCreating = $derived(
    isEditable &&
      options.createDisplayMode === 'row' &&
      table.atoms.creatingRow.get()?.id === row.id,
  );

  // Plain text cells show a tooltip when cut off; display columns never.
  const overflowTooltip = $derived.by((): ST_Renderable => {
    if (
      options.enableCellOverflowTooltip !== true ||
      isSkeleton ||
      isDisplay ||
      columnDef.overflowTooltip === false
    ) {
      return null;
    }
    return typeof columnDef.overflowTooltip === 'function'
      ? columnDef.overflowTooltip(args)
      : String(cell.getValue() ?? '');
  });

  // Only a locked column follows a column drag, for its overlay.
  const isLocked = $derived(
    options.enableColumnOrdering !== false &&
      columnDef.enableColumnOrdering === false,
  );
  const dragActive = $derived(isLocked && !!table.atoms.draggingColumn.get());

  // Row drags keep their dashed outline; column drags show nothing on the
  // body. A border spans the row borders.
  const draggingBorders = $derived.by(() => {
    if (showResizeGuide) {
      return { borderInlineEnd: '1px solid var(--color-primary)' };
    }
    const rowDragBorder =
      table.atoms.draggingRow.get()?.id === row.id
        ? '1px dashed var(--color-muted-foreground)'
        : table.atoms.hoveredRow.get()?.id === row.id
          ? '2px dashed var(--color-primary)'
          : undefined;
    return rowDragBorder
      ? {
          borderBottom: rowDragBorder,
          borderInlineEnd: column.getIsLastColumn() ? rowDragBorder : undefined,
          borderInlineStart: column.getIsFirstColumn()
            ? rowDragBorder
            : undefined,
          borderTop: rowDragBorder,
        }
      : undefined;
  });

  const handleDragEnter = (
    event: DragEvent & { currentTarget: EventTarget & HTMLTableCellElement },
  ) => {
    tableCellProps.props.ondragenter?.(event);
    if (
      options.enableGrouping &&
      table.atoms.hoveredColumn.get()?.id === 'drop-zone'
    ) {
      table.setHoveredColumn(null);
    }
    if (options.enableColumnOrdering) {
      getST_ColumnDropTargetProps(column).onDragEnter();
    }
  };

  const handleDragOver = (
    event: DragEvent & { currentTarget: EventTarget & HTMLTableCellElement },
  ) => {
    tableCellProps.props.ondragover?.(event);
    if (table.atoms.draggingColumn.get()) {
      getST_ColumnDropTargetProps(column).onDragOver(event);
    } else {
      event.preventDefault();
    }
  };

  const handleContextMenu = (
    event: MouseEvent & { currentTarget: HTMLTableCellElement },
  ) => {
    tableCellProps.props.oncontextmenu?.(event);
    if (isRightClickable) {
      event.preventDefault();
      table.refs.actionCellRef.current = event.currentTarget;
      table.setActionCell(cell);
    }
  };

  const handleDoubleClick = (
    event: MouseEvent & { currentTarget: HTMLTableCellElement },
  ) => {
    tableCellProps.props.ondblclick?.(event);
    openEditingCell({ cell, table });
  };

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLTableCellElement },
  ) => {
    tableCellProps.props.onkeydown?.(event);
    cellKeyboardShortcuts({
      cell,
      cellValue: cell.getValue<string>(),
      event,
      table,
    });
  };
</script>

{#snippet value()}
  {#if showClickToCopyButton}
    <ST_CopyButton {cell}>
      <ST_TableBodyCellValue
        {cell}
        {rowRef}
        {staticColumnIndex}
        {staticRowIndex}
      />
    </ST_CopyButton>
  {:else}
    <ST_TableBodyCellValue {cell} {rowRef} {staticColumnIndex} {staticRowIndex} />
  {/if}
{/snippet}

<td
  data-flip-column={column.id}
  data-index={staticColumnIndex}
  data-pinned={isColumnPinned || undefined}
  tabindex={options.enableKeyboardShortcuts ? 0 : undefined}
  {...tableCellProps.props}
  class={cn(
    'content-center overflow-hidden text-sm -outline-offset-1',
    density === 'compact'
      ? 'h-10 px-2'
      : density === 'spacious'
        ? 'h-14 px-4'
        : 'h-12 px-3',
    viewSettings.wrapText
      ? 'py-1 wrap-break-word whitespace-normal'
      : 'truncate',
    // Wrapped text in a grid row shows in full: the density height becomes
    // the minimum.
    viewSettings.wrapText &&
      isGrid &&
      (density === 'compact'
        ? 'h-auto min-h-10'
        : density === 'spacious'
          ? 'h-auto min-h-14'
          : 'h-auto min-h-12'),
    gridLineClassName(viewSettings.gridLines, column.getIsLastColumn()),
    '[table[data-size-resetting]_&]:transition-[width,min-width] [table[data-size-resetting]_&]:duration-200 [table[data-size-resetting]_&]:ease-out motion-reduce:[table[data-size-resetting]_&]:transition-none',
    isLastRow && 'border-b-0',
    isDisplay && 'px-0',
    align === 'center'
      ? 'text-center'
      : align === 'right'
        ? 'flex-row-reverse text-end'
        : align === 'left'
          ? 'text-start'
          : align === 'justify'
            ? 'text-justify'
            : isDisplay
              ? 'justify-center text-center'
              : 'text-start',
    isGrid && 'items-center',
    isRightClickable
      ? 'cursor-context-menu'
      : isEditable && options.editDisplayMode === 'cell' && 'cursor-pointer',
    isActionCell && 'outline outline-1 outline-muted-foreground',
    (isActionCell ||
      (options.editDisplayMode === 'cell' && isEditable) ||
      (options.editDisplayMode === 'table' && (isCreating || isEditing))) &&
      'hover:outline hover:outline-1 hover:outline-muted-foreground',
    isLocked && lockedCellClassName(dragActive),
    styles.className,
  )}
  oncontextmenu={handleContextMenu}
  ondblclick={handleDoubleClick}
  ondragenter={handleDragEnter}
  ondragover={handleDragOver}
  onkeydown={handleKeyDown}
  style={[
    styleToString({ ...styles.style, ...draggingBorders }),
    tableCellProps.props.style,
  ]
    .filter(Boolean)
    .join('; ')}
>
  {#if tableCellProps.children}
    {@render tableCellProps.children()}
  {:else}
    {#if cell.getIsPlaceholder()}
      <ST_Render value={columnDef.PlaceholderCell?.(args) ?? null} />
    {:else if isSkeleton}
      <Skeleton
        {...skeletonProps}
        style={[`height: 20px; width: ${skeletonWidth}px`, skeletonProps?.style]
          .filter(Boolean)
          .join('; ')}
      />
    {:else if isDisplay && (GROUPED_ROW_DISPLAY_COLUMN_IDS.includes(column.id) || !row.getIsGrouped())}
      <ST_Render
        value={columnDef.Cell?.({
          cell,
          column,
          renderedCellValue: cell.renderValue() as ST_Renderable,
          row,
          rowRef,
          staticColumnIndex,
          staticRowIndex,
          table,
        })}
      />
    {:else if isCreating || isEditing}
      <ST_EditCellTextField {cell} />
    {:else if overflowTooltip !== null}
      <ST_OverflowText tooltip={overflowTooltip} wrap={viewSettings.wrapText}>
        {@render value()}
      </ST_OverflowText>
    {:else}
      {@render value()}
    {/if}
    {#if cell.getIsGrouped() && !columnDef.GroupedCell}
      {' '}({row.subRows?.length})
    {/if}
  {/if}
</td>
