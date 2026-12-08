<script lang="ts" module>
  import {
    type ButtonProps,
    type ST_Column,
    type ST_RefObject,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { applyColumnReorder } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { isColumnDragCancelled } from '@/components/ui/shadcn-table/shared/utils/drag.utils';
  import { getST_ColumnFlipPositions } from '@/components/ui/shadcn-table/hooks/useST_ColumnFlip.svelte';
  import {
    type ST_TouchDragEvent,
    useST_TouchDrag,
  } from '@/components/ui/shadcn-table/hooks/useST_TouchDrag.svelte';

  /**
   * The column drag source handlers, shared by the header cell and its grip,
   * for the mouse and the touch path: the start marks the dragging column with
   * the header cell as the drag image; the end groups on a drop-zone drop,
   * reorders on any other accepted drop (handing the layout offsets to the
   * column slide first) and ignores a cancelled drag. A mouse drag reads the
   * cancel from its `dataTransfer`, a touch drag passes it.
   */
  export const getST_ColumnDragHandlers = <TData extends ST_RowData>(
    column: ST_Column<TData>,
    tableHeadCellRef: ST_RefObject<HTMLTableCellElement | null>,
  ) => {
    const table = column.table;

    const onDragStart = (event: DragEvent | ST_TouchDragEvent) => {
      table.setDraggingColumn(column);
      const dragImage = tableHeadCellRef.current;
      if (dragImage && 'dataTransfer' in event && event.dataTransfer) {
        try {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setDragImage(dragImage, 0, 0);
        } catch (e) {
          console.error(e);
        }
      }
    };

    const onDragEnd = (
      event: DragEvent | ST_TouchDragEvent,
      cancelled = 'dataTransfer' in event && isColumnDragCancelled(event),
    ) => {
      const draggingColumn = table.atoms.draggingColumn.get();
      const hoveredColumn = table.atoms.hoveredColumn.get();
      if (hoveredColumn?.id === 'drop-zone') {
        column.toggleGrouping();
      } else if (
        table.options.enableColumnOrdering &&
        hoveredColumn &&
        hoveredColumn.id !== draggingColumn?.id &&
        !cancelled
      ) {
        table.setColumnFlipPending({
          dragDrop: true,
          movedId: column.id,
          positions: getST_ColumnFlipPositions(table),
        });
        applyColumnReorder(column, hoveredColumn as ST_Column<TData>, table);
      }
      table.setDraggingColumn(null);
      table.setHoveredColumn(null);
    };

    return { onDragEnd, onDragStart };
  };
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_GrabHandleButton from '@/components/ui/shadcn-table/components/buttons/ST_GrabHandleButton.svelte';

  type ButtonEvent<E extends Event> = E & {
    currentTarget: EventTarget & HTMLElement;
  };

  let {
    column,
    tableHeadCellRef,
    ...rest
  }: ButtonProps & {
    column: ST_Column<TData>;
    tableHeadCellRef: ST_RefObject<HTMLTableCellElement | null>;
  } = $props();

  const table = $derived(column.table);
  const iconButtonProps = $derived({
    ...parseFromValuesOrFunc(table.options.stColumnDragHandleProps, {
      column,
      table,
    }),
    ...parseFromValuesOrFunc(column.columnDef.stColumnDragHandleProps, {
      column,
      table,
    }),
    ...rest,
  } as ButtonProps);

  const dragHandlers = () => getST_ColumnDragHandlers(column, tableHeadCellRef);

  // The grip sits inside the draggable header cell, so its drag events stop
  // here instead of running the cell's handlers a second time.
  const handleDragStart = (event: ButtonEvent<DragEvent>) => {
    event.stopPropagation();
    iconButtonProps.ondragstart?.(event as never);
    dragHandlers().onDragStart(event);
  };

  const handleDragEnd = (event: ButtonEvent<DragEvent>) => {
    event.stopPropagation();
    iconButtonProps.ondragend?.(event as never);
    dragHandlers().onDragEnd(event);
  };

  // A finger drags the grip at once; the app's drag handlers get the pointer
  // event of the moment.
  const touchDrag = useST_TouchDrag({
    getGhostSource: () => tableHeadCellRef.current,
    onEnd: (event, cancelled) => {
      iconButtonProps.ondragend?.(event as never);
      dragHandlers().onDragEnd(event, cancelled);
    },
    onStart: (event) => {
      iconButtonProps.ondragstart?.(event as never);
      dragHandlers().onDragStart(event);
    },
  });

  // The header cell's own touch hold must not start under the grip.
  const handlePointerDown = (event: ButtonEvent<PointerEvent>) => {
    iconButtonProps.onpointerdown?.(event as never);
    if (event.pointerType === 'touch') event.stopPropagation();
    touchDrag.onPointerDown(event);
  };
</script>

<ST_GrabHandleButton
  {...{
    ...iconButtonProps,
    ondragend: handleDragEnd,
    ondragstart: handleDragStart,
    onpointerdown: handlePointerDown,
  } as ButtonProps}
/>
