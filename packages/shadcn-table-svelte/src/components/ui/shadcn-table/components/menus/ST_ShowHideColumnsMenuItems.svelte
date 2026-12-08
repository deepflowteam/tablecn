<script lang="ts" generics="TData extends ST_RowData">
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import { applyColumnReorder } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { isColumnDragCancelled } from '@/components/ui/shadcn-table/shared/utils/drag.utils';
  import ST_ColumnPinningButtons from '@/components/ui/shadcn-table/components/buttons/ST_ColumnPinningButtons.svelte';
  import ST_GrabHandleButton from '@/components/ui/shadcn-table/components/buttons/ST_GrabHandleButton.svelte';
  import ST_ShowHideColumnsMenuItems from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenuItems.svelte';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';
  import { getST_ColumnFlipPositions } from '@/components/ui/shadcn-table/hooks/useST_ColumnFlip.svelte';
  import { useST_TouchDrag } from '@/components/ui/shadcn-table/hooks/useST_TouchDrag.svelte';

  let {
    class: className,
    column,
    hoveredColumn,
    isNestedColumns,
    setHoveredColumn,
    ...rest
  }: Omit<DropdownMenuPrimitive.ItemProps, 'children' | 'child'> & {
    column: ST_Column<TData>;
    /** The column a dragged menu row is over. */
    hoveredColumn: ST_Column<TData> | null;
    isNestedColumns: boolean;
    setHoveredColumn: (column: ST_Column<TData> | null) => void;
  } = $props();

  const options = $derived(column.table.options);
  const columnDef = $derived(column.columnDef);

  const handleToggleColumnHidden = () => {
    if (columnDef.columnDefType === 'group') {
      const switchChecked = column.getIsVisible();
      column.columns?.forEach((childColumn: ST_Column<TData>) => {
        childColumn.toggleVisibility(!switchChecked);
      });
    } else {
      column.toggleVisibility();
    }
  };

  let rowElement = $state<HTMLDivElement | null>(null);
  let isDragging = $state(false);

  const handleDragStart = (event: DragEvent) => {
    isDragging = true;
    try {
      event.dataTransfer?.setDragImage(rowElement as HTMLElement, 0, 0);
    } catch (e) {
      console.error(e);
    }
  };

  const endDrag = (cancelled: boolean) => {
    isDragging = false;
    const target = hoveredColumn;
    setHoveredColumn(null);
    if (target && !cancelled) {
      const { table } = column;
      // The column slide reads where every header sat before the reorder,
      // measured as the slide measures: from the table's left edge.
      table.setColumnFlipPending({
        dragDrop: false,
        movedId: column.id,
        positions: getST_ColumnFlipPositions(table),
      });
      applyColumnReorder(column, target, table);
    }
  };

  // A finger drags the grip at once, with a copy of the row under it.
  const touchDrag = useST_TouchDrag({
    getGhostSource: () => rowElement,
    onEnd: (_event, cancelled) => endDrag(cancelled),
    onStart: () => {
      isDragging = true;
    },
  });

  const handleDragEnter = () => {
    if (!isDragging && columnDef.enableColumnOrdering !== false) {
      setHoveredColumn(column);
    }
  };

  // Accepting the drop over a row keeps its dragend from reading as cancelled.
  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect =
        columnDef.enableColumnOrdering !== false ? 'move' : 'none';
    }
  };

  const itemClassName = $derived(
    cn('my-0 flex-1 items-center justify-start -outline-offset-2', className),
  );
</script>

{#snippet label()}
  <span
    class={cn(
      'flex items-center gap-2',
      columnDef.columnDefType === 'display' && 'opacity-50',
      !column.getCanHide() && 'text-muted-foreground',
    )}
  >
    <ST_ColumnIcon {column} />
    <ST_Render value={columnDef.header} />
  </span>
{/snippet}

{#if columnDef.header && columnDef.visibleInShowHideMenu !== false}
  <!-- The drag handle and pin buttons sit beside the menu item, not in it;
       the menu swallows Tab, so the controls beside the item take it. -->
  <div
    bind:this={rowElement}
    class={cn(
      'flex items-center gap-2 rounded-md',
      isDragging &&
        'opacity-50 outline-2 outline-muted-foreground outline-dashed',
      !isDragging &&
        hoveredColumn?.id === column.id &&
        'outline-2 outline-primary outline-dashed',
    )}
    data-column={column.id}
    ondragenter={handleDragEnter}
    ondragover={handleDragOver}
    onkeydown={(event) => {
      if (event.key === 'Tab') event.stopPropagation();
    }}
    role="presentation"
    style="padding-left: {(column.depth + 0.5) * 2}rem"
  >
    {#if columnDef.columnDefType !== 'group' && options.enableColumnOrdering && !isNestedColumns}
      {#if columnDef.enableColumnOrdering !== false}
        <ST_GrabHandleButton
          ondragend={(event) => endDrag(isColumnDragCancelled(event))}
          ondragstart={handleDragStart}
          onpointerdown={touchDrag.onPointerDown}
        />
      {:else}
        <div class="w-7"></div>
      {/if}
    {/if}
    {#if options.enableColumnPinning}
      {#if column.getCanPin()}
        <ST_ColumnPinningButtons {column} />
      {:else}
        <div class="w-17.5"></div>
      {/if}
    {/if}
    {#if options.enableHiding}
      <DropdownMenu.CheckboxItem
        bind:checked={() => column.getIsVisible(), handleToggleColumnHidden}
        disabled={!column.getCanHide()}
        {...rest}
        class={itemClassName}
      >
        {@render label()}
      </DropdownMenu.CheckboxItem>
    {:else}
      <DropdownMenu.Item {...rest} class={itemClassName}>
        {@render label()}
      </DropdownMenu.Item>
    {/if}
  </div>
  {#each column.columns ?? [] as child, index (`${index}-${child.id}`)}
    <ST_ShowHideColumnsMenuItems
      column={child}
      {hoveredColumn}
      {isNestedColumns}
      {setHoveredColumn}
    />
  {/each}
{/if}
