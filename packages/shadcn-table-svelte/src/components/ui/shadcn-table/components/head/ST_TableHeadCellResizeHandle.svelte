<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { resetColumnSizeAnimated } from '@/components/ui/shadcn-table/shared/utils/column.utils';

  /**
   * A full-height hairline on the column's trailing edge: invisible at rest,
   * lit while the pointer is over the header cell, primary while resizing;
   * double-click resets the width.
   */
  let {
    class: className,
    header,
    style,
    ...rest
  }: DivProps & { header: ST_Header<TData> } = $props();

  const table = $derived(header.table);
  const column = $derived(header.column);
  const columnResizing = $derived(table.atoms.columnResizing.get());
  const isResizing = $derived(columnResizing.isResizingColumn === column.id);
  const transform = $derived(
    isResizing && table.options.columnResizeMode === 'onEnd'
      ? `transform: translateX(${
          (table.options.columnResizeDirection === 'rtl' ? -1 : 1) *
          (columnResizing.deltaOffset ?? 0)
        }px)`
      : undefined,
  );

  // The header cell is draggable: without preventDefault a resize gesture
  // starts a column drag and swallows the mouseup.
  const handleMouseDown = (event: MouseEvent) => {
    event.preventDefault();
    header.getResizeHandler()(event);
  };
</script>

<!-- The handle is wholly inside its own cell: one reaching into the next cell
     is covered there, since every head cell is its own layer. -->
<div
  aria-hidden="true"
  {...rest}
  class={cn(
    'absolute inset-e-0 top-0 z-10 h-full w-2 cursor-col-resize touch-none select-none',
    className,
  )}
  data-slot="st-resize-handle"
  ondblclick={() => {
    table.setColumnResizing((old) => ({ ...old, isResizingColumn: false }));
    resetColumnSizeAnimated(column);
  }}
  onmousedown={handleMouseDown}
  ontouchstart={(event) => header.getResizeHandler()(event)}
  style={[transform, style].filter(Boolean).join('; ') || undefined}
>
  <span
    class={cn(
      'absolute inset-y-0 inset-e-0 w-px bg-transparent transition-colors group-hover/th:bg-foreground/15',
      isResizing && 'bg-primary group-hover/th:bg-primary',
    )}
  ></span>
</div>
