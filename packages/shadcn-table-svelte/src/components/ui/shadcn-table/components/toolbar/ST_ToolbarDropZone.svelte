<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { isST_TouchDragEvent } from '@/components/ui/shadcn-table/shared/utils/drag.utils';

  let {
    table,
    ...rest
  }: DivProps & { table: ST_TableInstance<TData> } = $props();

  const draggingColumn = $derived(table.atoms.draggingColumn.get());
  const isHovered = $derived(
    table.atoms.hoveredColumn.get()?.id === 'drop-zone',
  );

  const handleDragEnter = () => {
    table.setHoveredColumn({ id: 'drop-zone' });
  };

  // A touch drag that leaves the zone or is cancelled over it clears the
  // zone's hover.
  const handleDragLeave = (
    event: DragEvent & { currentTarget: EventTarget & HTMLDivElement },
  ) => {
    if (!isST_TouchDragEvent(event)) return;
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    if (table.atoms.hoveredColumn.get()?.id === 'drop-zone') {
      table.setHoveredColumn(null);
    }
  };

  // The drop is accepted and, for a touch drag, the zone takes the hover back
  // from the column auto-scroll.
  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (
      isST_TouchDragEvent(event) &&
      table.atoms.hoveredColumn.get()?.id !== 'drop-zone'
    ) {
      table.setHoveredColumn({ id: 'drop-zone' });
    }
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  };

  $effect(() => {
    table.setShowToolbarDropZone(
      !!table.options.enableGrouping &&
        !!draggingColumn &&
        draggingColumn.columnDef.enableGrouping !== false &&
        !table.atoms.grouping.get().includes(draggingColumn.id),
    );
  });
</script>

{#if table.atoms.showToolbarDropZone.get()}
  <div
    data-slot="st-toolbar-drop-zone"
    ondragenter={handleDragEnter}
    ondragleave={handleDragLeave}
    ondragover={handleDragOver}
    role="presentation"
    {...rest}
    class={cn(
      'absolute z-4 box-border flex h-full w-full items-center justify-center border-2 border-dashed border-primary backdrop-blur-sm',
      isHovered ? 'bg-primary/20' : 'bg-primary/10',
      rest.class,
    )}
  >
    <p class="italic">
      {table.options.localization.dropToGroupBy.replace(
        '{column}',
        draggingColumn?.columnDef?.header ?? '',
      )}
    </p>
  </div>
{/if}
