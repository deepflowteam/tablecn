<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ButtonProps,
    type ST_RefObject,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_GrabHandleButton from '@/components/ui/shadcn-table/components/buttons/ST_GrabHandleButton.svelte';
  import { getST_RowFlipPositions } from '@/components/ui/shadcn-table/hooks/useST_RowFlip.svelte';
  import { useST_TouchDrag } from '@/components/ui/shadcn-table/hooks/useST_TouchDrag.svelte';

  type ButtonEvent<E extends Event> = E & {
    currentTarget: EventTarget & HTMLElement;
  };

  let {
    row,
    rowRef,
    ...rest
  }: ButtonProps & {
    row: ST_Row<TData>;
    rowRef: ST_RefObject<HTMLTableRowElement | null>;
  } = $props();

  const table = $derived(row.table);
  const iconButtonProps = $derived({
    ...parseFromValuesOrFunc(table.options.stRowDragHandleProps, {
      row,
      table,
    }),
    ...rest,
  } as ButtonProps);

  const handleDragStart = (event: ButtonEvent<DragEvent>) => {
    iconButtonProps.ondragstart?.(event as never);
    try {
      event.dataTransfer?.setDragImage(rowRef.current as HTMLElement, 0, 0);
    } catch (e) {
      console.error(e);
    }
    table.setDraggingRow(row);
  };

  const handleDragEnd = (event: Event) => {
    // A drop on a row: measured before the consumer's handler reorders the
    // data, so the rows can slide from where they sat.
    if (table.atoms.hoveredRow.get()) {
      table.setRowFlipPending({
        movedRow: row.original,
        positions: getST_RowFlipPositions(table),
      });
    }
    iconButtonProps.ondragend?.(event as never);
    table.setDraggingRow(null);
    table.setHoveredRow(null);
    // A drop that left the order as it was hands over nothing.
    setTimeout(() => {
      if (table.atoms.rowFlipPending.get()) table.setRowFlipPending(null);
    });
  };

  // A finger drags the grip at once; the app's drag handlers get the pointer
  // event of the moment, and a cancelled touch drop hovers no row.
  const touchDrag = useST_TouchDrag({
    getGhostSource: () => rowRef.current,
    getScrollContainer: () => table.refs.tableContainerRef.current,
    onEnd: (event, cancelled) => {
      if (cancelled) table.setHoveredRow(null);
      handleDragEnd(event);
    },
    onStart: (event) => {
      iconButtonProps.ondragstart?.(event as never);
      table.setDraggingRow(row);
    },
  });

  const handlePointerDown = (event: ButtonEvent<PointerEvent>) => {
    iconButtonProps.onpointerdown?.(event as never);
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
  location="row"
/>
