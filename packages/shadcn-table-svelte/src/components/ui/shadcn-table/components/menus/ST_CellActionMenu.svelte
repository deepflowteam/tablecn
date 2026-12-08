<script lang="ts" generics="TData extends ST_RowData">
  import { tick } from 'svelte';
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { renderComponent } from '@tanstack/svelte-table';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Cell,
    type ST_Renderable,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { openEditingCell } from '@/components/ui/shadcn-table/shared/utils/cell.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_ActionMenuItem from '@/components/ui/shadcn-table/components/menus/ST_ActionMenuItem.svelte';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  /** The menu a right click on a body cell opens, over that cell. */
  let {
    class: className,
    table,
    ...rest
  }: Omit<DropdownMenuPrimitive.ContentProps, 'children' | 'child'> & {
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const cell = $derived(table.atoms.actionCell.get() as ST_Cell<TData> | null);
  // The cell sets its element in the ref before it becomes the action cell.
  const anchorEl = $derived(cell ? table.refs.actionCellRef.current : null);
  const anchorHeight = $derived(anchorEl?.getBoundingClientRect().height ?? 0);

  // The menu unmounts when it closes, so focus goes back to the cell here.
  const handleClose = () => {
    const anchor = table.refs.actionCellRef.current;
    table.setActionCell(null);
    table.refs.actionCellRef.current = null;
    tick().then(() => {
      if (!table.atoms.editingCell.get()) anchor?.focus();
    });
  };

  const items = $derived.by((): ST_Renderable[] => {
    if (!cell) return [];
    const { column, row } = cell;
    const { columnDef } = column;
    const internalMenuItems: ST_Renderable[] = [];
    if (
      parseFromValuesOrFunc(options.enableClickToCopy, cell) ===
        'context-menu' ||
      parseFromValuesOrFunc(columnDef.enableClickToCopy, cell) ===
        'context-menu'
    ) {
      internalMenuItems.push(
        renderComponent(ST_ActionMenuItem, {
          icon: renderComponent(options.icons.ContentCopy, {}),
          label: options.localization.copy,
          onclick: (event: MouseEvent) => {
            event.stopPropagation();
            navigator.clipboard.writeText(cell.getValue() as string);
            handleClose();
          },
        }),
      );
    }
    if (
      parseFromValuesOrFunc(options.enableEditing, row) &&
      options.editDisplayMode === 'cell'
    ) {
      internalMenuItems.push(
        renderComponent(ST_ActionMenuItem, {
          icon: renderComponent(options.icons.EditIcon, {}),
          label: options.localization.edit,
          onclick: () => {
            openEditingCell({ cell, table });
            handleClose();
          },
        }),
      );
    }
    const renderActionProps = {
      cell,
      closeMenu: handleClose,
      column,
      internalMenuItems,
      row,
      table,
    };
    return (
      columnDef.renderCellActionMenuItems?.(renderActionProps) ??
      options.renderCellActionMenuItems?.(renderActionProps) ??
      internalMenuItems
    );
  });
</script>

{#if cell && items.length}
  <DropdownMenu.Root
    bind:open={
      () => true,
      (next) => {
        if (!next) handleClose();
      }
    }
  >
    <!-- align, alignOffset and sideOffset, measured from the anchor's bottom
         edge, put the menu at top = anchorTop - 8, left = anchorLeft + 100.
         Chrome on macOS opens the context menu on mousedown and a menu item
         selects on the right-button pointerup that follows, so it is
         swallowed. -->
    <DropdownMenu.Content
      align="start"
      alignOffset={100}
      customAnchor={anchorEl}
      onclick={(event) => event.stopPropagation()}
      onCloseAutoFocus={(event) => event.preventDefault()}
      onpointerupcapture={(event) => {
        if (event.button === 2) event.stopPropagation();
      }}
      sideOffset={-(anchorHeight + 8)}
      {...rest}
      class={cn('w-max', className)}
    >
      {#each items as item, index (index)}
        <ST_Render value={item} />
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Root>
{/if}
