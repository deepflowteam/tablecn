<script lang="ts" generics="TData extends ST_RowData">
  import { type Component, type Snippet } from 'svelte';
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { renderSnippet } from '@tanstack/svelte-table';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_ColumnPinningPosition,
    type ST_Header,
    type ST_IconProps,
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import {
    getColumnFilterFnName,
    getDefaultColumnFilterFn,
    resetColumnSizeAnimated,
  } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { getFilterFocusTarget } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_FilterOptionMenu from '@/components/ui/shadcn-table/components/menus/ST_FilterOptionMenu.svelte';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  type MenuItem = {
    disabled?: boolean;
    Icon: Component<ST_IconProps>;
    iconClass?: string;
    key: string;
    label: string;
    onSelect?: () => void;
    /** The item opens the filter modes as a submenu. */
    filterModes?: boolean;
  };

  /**
   * The column menu: only the items that apply right now. Sorting stacks onto
   * the other columns' sorts; the active direction is the one disabled item
   * besides Fixed position on a locked column.
   */
  let {
    anchorEl = null,
    class: className,
    header,
    onOpenChange,
    open = $bindable(false),
    setAnchorEl,
    trigger,
    ...rest
  }: Omit<DropdownMenuPrimitive.ContentProps, 'children' | 'child'> & {
    /** Opens the menu over this element when no `trigger` is given; `null` while closed. */
    anchorEl?: HTMLElement | null;
    header: ST_Header<TData>;
    /** Called when the menu opens or closes from its `trigger`. */
    onOpenChange?: (open: boolean) => void;
    /** Whether the menu is open, with a `trigger`. */
    open?: boolean;
    /** Clears the anchor when the anchored menu closes. */
    setAnchorEl?: (anchorEl: HTMLElement | null) => void;
    /** The element that opens the menu: spread the props on a button. */
    trigger?: Snippet<[Record<string, unknown>]>;
  } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const icons = $derived(options.icons);
  const localization = $derived(options.localization);
  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);

  const setOpen = (next: boolean) => {
    if (trigger) {
      open = next;
      onOpenChange?.(next);
    } else if (!next) {
      setAnchorEl?.(null);
    }
  };

  const closeMenu = () => setOpen(false);

  const handleClearSort = () => {
    column.clearSorting();
    closeMenu();
  };

  const handleSort = (desc: boolean) => {
    column.toggleSorting(desc, true);
    closeMenu();
  };

  const handleResetColumnSize = () => {
    table.setColumnResizing((old) => ({ ...old, isResizingColumn: false }));
    resetColumnSizeAnimated(column);
    closeMenu();
  };

  const handleHideColumn = () => {
    column.toggleVisibility(false);
    closeMenu();
  };

  const handlePinColumn = (pinDirection: ST_ColumnPinningPosition) => {
    column.pin(pinDirection);
    closeMenu();
  };

  const handleGroupByColumn = () => {
    column.toggleGrouping();
    table.setColumnOrder((old) => ['st-row-expand', ...old]);
    closeMenu();
  };

  const handleClearFilter = () => {
    column.setFilterValue(undefined);
    if (options.columnFilterDisplayMode === 'chips') {
      table.setFilterChips((old) => ({
        ...old,
        columnIds: old.columnIds.filter((id) => id !== column.id),
        openAnchor: old.openColumnId === column.id ? null : old.openAnchor,
        openColumnId: old.openColumnId === column.id ? null : old.openColumnId,
      }));
    }
    closeMenu();
    if (['empty', 'notEmpty'].includes(getColumnFilterFnName(columnDef))) {
      table.setColumnFilterFns((prev) => ({
        ...prev,
        [header.id]:
          allowedColumnFilterOptions?.[0] ??
          getDefaultColumnFilterFn(columnDef),
      }));
    }
  };

  // "Filter" hands focus to the column's filter input when the menu closes,
  // instead of back to the opener; in chips mode the editor opens on the
  // header cell and keeps the focus it takes.
  let focusFilterOnClose = false;
  let keepEditorFocusOnClose = false;

  const handleFilterByColumn = () => {
    if (options.columnFilterDisplayMode === 'chips') {
      table.setFilterChips((old) => ({
        columnIds: old.columnIds.includes(column.id)
          ? old.columnIds
          : [...old.columnIds, column.id],
        openAnchor: 'header',
        openColumnId: column.id,
      }));
      keepEditorFocusOnClose = true;
    } else {
      table.setShowColumnFilters(true);
      focusFilterOnClose = true;
    }
    closeMenu();
  };

  const allowedColumnFilterOptions = $derived(
    columnDef.columnFilterModeOptions ?? options.columnFilterModeOptions,
  );

  const showFilterModeSubMenu = $derived(
    options.columnFilterDisplayMode === 'subheader' &&
      !!options.enableColumnFilterModes &&
      columnDef.enableColumnFilterModes !== false &&
      !columnDef.filterSelectOptions &&
      (allowedColumnFilterOptions === undefined ||
        !!allowedColumnFilterOptions?.length),
  );

  const isLocked = $derived(
    options.enableColumnOrdering === false ||
      columnDef.enableColumnOrdering === false,
  );

  const groups = $derived.by((): MenuItem[][] => {
    const columnFilterValue = column.getFilterValue();
    const hasFilterValue = Array.isArray(columnFilterValue)
      ? columnFilterValue.some((value) => value != null && value !== '')
      : columnFilterValue != null && columnFilterValue !== '';
    const sorted = column.getIsSorted();
    const pinned = column.getIsPinned();
    const size = table.atoms.columnSizing.get()[column.id];

    const sortAndFilterItems: MenuItem[] = [];
    if (options.enableSorting !== false && column.getCanSort()) {
      sortAndFilterItems.push(
        {
          disabled: sorted === 'asc',
          Icon: icons.ArrowUpwardIcon,
          key: 'sort-asc',
          label: localization.sortAscending,
          onSelect: () => handleSort(false),
        },
        {
          disabled: sorted === 'desc',
          Icon: icons.ArrowDownwardIcon,
          key: 'sort-desc',
          label: localization.sortDescending,
          onSelect: () => handleSort(true),
        },
      );
      if (sorted && options.enableSortingRemoval !== false) {
        sortAndFilterItems.push({
          Icon: icons.CloseIcon,
          key: 'clear-sort',
          label: localization.clearSort,
          onSelect: handleClearSort,
        });
      }
    }
    if (options.enableColumnFilters !== false && column.getCanFilter()) {
      sortAndFilterItems.push({
        filterModes: showFilterModeSubMenu,
        Icon: icons.FilterListIcon,
        key: 'filter',
        label: localization.filter,
        onSelect: handleFilterByColumn,
      });
      if (hasFilterValue) {
        sortAndFilterItems.push({
          Icon: icons.CloseIcon,
          key: 'clear-filter',
          label: localization.clearFilter,
          onSelect: handleClearFilter,
        });
      }
    }

    const layoutItems: MenuItem[] = [];
    if (options.enableColumnPinning && column.getCanPin()) {
      if (pinned !== 'start') {
        layoutItems.push({
          Icon: icons.PushPinIcon,
          key: 'pin-start',
          label: localization.pinToStart,
          onSelect: () => handlePinColumn('start'),
        });
      }
      if (pinned !== 'end') {
        layoutItems.push({
          Icon: icons.PushPinIcon,
          iconClass: 'rotate-90',
          key: 'pin-end',
          label: localization.pinToEnd,
          onSelect: () => handlePinColumn('end'),
        });
      }
      if (pinned) {
        layoutItems.push({
          Icon: icons.PushPinOffIcon,
          key: 'unpin',
          label: localization.unpin,
          onSelect: () => handlePinColumn(false),
        });
      }
    }
    if (
      options.enableColumnResizing &&
      column.getCanResize() &&
      size !== undefined &&
      size !== columnDef.size
    ) {
      layoutItems.push({
        Icon: icons.RestartAltIcon,
        key: 'reset-size',
        label: localization.resetColumnSize,
        onSelect: handleResetColumnSize,
      });
    }
    if (options.enableGrouping && column.getCanGroup()) {
      layoutItems.push({
        Icon: icons.DynamicFeedIcon,
        key: 'group',
        label: localization[
          column.getIsGrouped() ? 'ungroupByColumn' : 'groupByColumn'
        ]?.replace('{column}', String(columnDef.header)),
        onSelect: handleGroupByColumn,
      });
    }
    if (isLocked) {
      layoutItems.push({
        disabled: true,
        Icon: icons.LockIcon,
        key: 'fixed',
        label: localization.fixedPosition,
      });
    }

    const hideItems: MenuItem[] =
      options.enableHiding !== false && column.getCanHide()
        ? [
            {
              Icon: icons.VisibilityOffIcon,
              key: 'hide',
              label: localization.hideThisColumn,
              onSelect: handleHideColumn,
            },
          ]
        : [];

    return [sortAndFilterItems, layoutItems, hideItems].filter(
      (group) => group.length > 0,
    );
  });

  const customItems = $derived.by((): ST_Renderable[] | undefined => {
    const render =
      columnDef.renderColumnActionsMenuItems ??
      options.renderColumnActionsMenuItems;
    if (!render) return undefined;
    return render({
      closeMenu,
      column,
      internalColumnMenuItems: groups.flatMap((group, index) => [
        ...(index > 0 ? [renderSnippet(separator, undefined)] : []),
        ...group.map((item) => renderSnippet(menuItem, item)),
      ]),
      table,
    });
  });

  const focusFilterInput = () => {
    const filterInput = focusFilterOnClose
      ? getFilterFocusTarget(table, column.id)
      : undefined;
    focusFilterOnClose = false;
    filterInput?.focus();
    return !!filterInput;
  };

  const handleCloseAutoFocus = (event: Event) => {
    if (keepEditorFocusOnClose) {
      keepEditorFocusOnClose = false;
      event.preventDefault();
      return;
    }
    if (focusFilterInput()) {
      event.preventDefault();
    } else if (!trigger) {
      event.preventDefault();
      anchorEl?.focus();
    }
  };
</script>

{#snippet menuItem(item: MenuItem)}
  {#if item.filterModes}
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger>
        <item.Icon class={item.iconClass} />
        {item.label}
      </DropdownMenu.SubTrigger>
      <ST_FilterOptionMenu {header} isSubMenu onSelect={item.onSelect} />
    </DropdownMenu.Sub>
  {:else}
    <DropdownMenu.Item disabled={item.disabled} onSelect={item.onSelect}>
      <item.Icon class={item.iconClass} />
      {item.label}
    </DropdownMenu.Item>
  {/if}
{/snippet}

{#snippet separator()}
  <DropdownMenu.Separator />
{/snippet}

<DropdownMenu.Root bind:open={() => (trigger ? open : !!anchorEl), setOpen}>
  {#if trigger}
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        {@render trigger(props)}
      {/snippet}
    </DropdownMenu.Trigger>
  {/if}
  <DropdownMenu.Content
    align={trigger ? 'end' : 'start'}
    customAnchor={trigger ? undefined : anchorEl}
    onCloseAutoFocus={handleCloseAutoFocus}
    {...rest}
    class={cn(trigger ? 'w-44' : 'w-max', className)}
  >
    {#if customItems}
      {#each customItems as item, index (index)}
        <ST_Render value={item} />
      {/each}
    {:else}
      {#each groups as group, index (index)}
        {#if index > 0}
          {@render separator()}
        {/if}
        {#each group as item (item.key)}
          {@render menuItem(item)}
        {/each}
      {/each}
    {/if}
  </DropdownMenu.Content>
</DropdownMenu.Root>
