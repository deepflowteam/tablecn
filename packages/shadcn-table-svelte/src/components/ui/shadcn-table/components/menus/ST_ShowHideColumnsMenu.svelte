<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_RowData,
    type ST_StatefulTableOptions,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getDefaultColumnOrderIds } from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';
  import ST_ShowHideColumnsMenuItems from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenuItems.svelte';

  let {
    anchorEl = null,
    class: className,
    onOpenChange,
    open = $bindable(false),
    setAnchorEl,
    table,
    trigger,
    ...rest
  }: Omit<DropdownMenuPrimitive.ContentProps, 'children' | 'child'> & {
    /** The element the menu opens from when no `trigger` is given; `null` while closed. */
    anchorEl?: HTMLElement | null;
    /** Called when the menu opens or closes from its `trigger`. */
    onOpenChange?: (open: boolean) => void;
    /** Whether the menu is open, with a `trigger`. */
    open?: boolean;
    setAnchorEl?: (anchorEl: HTMLElement | null) => void;
    table: ST_TableInstance<TData>;
    /** The element that opens and closes the menu: spread the props on a button. */
    trigger?: Snippet<[Record<string, unknown>]>;
  } = $props();

  const options = $derived(table.options);
  const localization = $derived(options.localization);
  const columnOrder = $derived(table.atoms.columnOrder.get());

  const handleToggleAllColumns = (value?: boolean) => {
    table
      .getAllLeafColumns()
      .filter((col) => col.columnDef.enableHiding !== false)
      .forEach((col) => col.toggleVisibility(value));
  };

  const allColumns = $derived.by((): ST_Column<TData>[] => {
    const columns = table.getAllColumns();
    if (
      columnOrder.length > 0 &&
      !columns.some((col) => col.columnDef.columnDefType === 'group')
    ) {
      const centerLeafColumns = table.getCenterLeafColumns();
      return [
        ...table.getStartLeafColumns(),
        ...Array.from(new Set(columnOrder)).map((colId) =>
          centerLeafColumns.find((col) => col?.id === colId),
        ),
        ...table.getEndLeafColumns(),
      ].filter((col) => !!col);
    }
    return columns;
  });

  const isNestedColumns = $derived(
    allColumns.some((col) => col.columnDef.columnDefType === 'group'),
  );

  const hasColumnOrderChanged = $derived.by(() => {
    const initialOrder = table.initialState.columnOrder ?? [];
    return (
      columnOrder.length !== initialOrder.length ||
      !columnOrder.every((column, index) => column === initialOrder[index])
    );
  });

  let hoveredColumn = $state.raw<ST_Column<TData> | null>(null);
  const setHoveredColumn = (column: ST_Column<TData> | null) => {
    hoveredColumn = column;
  };

  const resetOrder = () =>
    table.setColumnOrder(
      getDefaultColumnOrderIds(
        {
          ...options,
          state: {
            columnOrder: table.atoms.columnOrder.get(),
            creatingRow: table.atoms.creatingRow.get(),
            grouping: table.atoms.grouping.get(),
            viewSettings: table.atoms.viewSettings.get(),
          },
        } as ST_StatefulTableOptions<TData>,
        true,
      ),
    );
</script>

<DropdownMenu.Root
  bind:open={
    () => (trigger ? open : !!anchorEl),
    (next) => {
      if (trigger) {
        open = next;
        onOpenChange?.(next);
      } else if (!next) {
        setAnchorEl?.(null);
      }
    }
  }
>
  {#if trigger}
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        {@render trigger(props)}
      {/snippet}
    </DropdownMenu.Trigger>
  {/if}
  <DropdownMenu.Content
    align="start"
    customAnchor={trigger ? undefined : anchorEl}
    {...rest}
    class={cn('w-max', className)}
  >
    <div class="flex justify-between p-2 pt-0">
      {#if options.enableHiding}
        <Button
          disabled={!table.getIsSomeColumnsVisible()}
          onclick={() => handleToggleAllColumns(false)}
          variant="ghost"
        >
          {localization.hideAll}
        </Button>
      {/if}
      {#if options.enableColumnOrdering}
        <Button
          disabled={!hasColumnOrderChanged}
          onclick={resetOrder}
          variant="ghost"
        >
          {localization.resetOrder}
        </Button>
      {/if}
      {#if options.enableColumnPinning}
        <Button
          disabled={!table.getIsSomeColumnsPinned()}
          onclick={() => table.resetColumnPinning(true)}
          variant="ghost"
        >
          {localization.unpinAll}
        </Button>
      {/if}
      {#if options.enableHiding}
        <Button
          disabled={table.getIsAllColumnsVisible()}
          onclick={() => handleToggleAllColumns(true)}
          variant="ghost"
        >
          {localization.showAll}
        </Button>
      {/if}
    </div>
    <DropdownMenu.Separator />
    {#each allColumns as column, index (`${index}-${column.id}`)}
      <ST_ShowHideColumnsMenuItems
        {column}
        {hoveredColumn}
        {isNestedColumns}
        {setHoveredColumn}
      />
    {/each}
  </DropdownMenu.Content>
</DropdownMenu.Root>
