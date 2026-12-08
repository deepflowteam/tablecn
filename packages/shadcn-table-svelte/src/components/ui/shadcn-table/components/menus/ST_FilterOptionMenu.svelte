<script lang="ts" module>
  const rangeModes = ['between', 'betweenInclusive', 'inNumberRange'];
  const emptyModes = ['empty', 'notEmpty'];
  const arrModes = [
    'arrIncludesSome',
    'arrIncludesAll',
    'arrIncludes',
    'arrIncludesNone',
  ];
  const rangeVariants = [
    'range-slider',
    'date-range',
    'datetime-range',
    'range',
  ];
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_FilterOption,
    type ST_Header,
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterFnName } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import {
    isFilterModeForVariant,
    stFilterOptions,
  } from '@/components/ui/shadcn-table/shared/utils/filterOption.utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_ActionMenuItem from '@/components/ui/shadcn-table/components/menus/ST_ActionMenuItem.svelte';
  import { getSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';

  /**
   * The filter mode list: a column's modes with a `header`, the global search
   * modes without one.
   */
  let {
    anchorEl = null,
    class: className,
    header,
    isSubMenu,
    onOpenChange,
    onSelect,
    open = $bindable(false),
    setAnchorEl,
    setFilterValue,
    trigger,
    ...rest
  }: Omit<DropdownMenuPrimitive.ContentProps, 'children' | 'child'> & {
    /** Opens the menu over this element when no `trigger` is given; `null` while closed. */
    anchorEl?: HTMLElement | null;
    header?: ST_Header<TData>;
    /** Rendered as the submenu of a `DropdownMenu.Sub` instead of its own menu. */
    isSubMenu?: boolean;
    /** Called when the menu opens or closes from its `trigger`. */
    onOpenChange?: (open: boolean) => void;
    onSelect?: () => void;
    /** Whether the menu is open, with a `trigger`. */
    open?: boolean;
    /** Clears the anchor when the anchored menu closes. */
    setAnchorEl?: (anchorEl: HTMLElement | null) => void;
    setFilterValue?: (filterValue: string | string[]) => void;
    /** The element that opens the menu: spread the props on a button. */
    trigger?: Snippet<[Record<string, unknown>]>;
  } = $props();

  // Context, not `header.table`: the global filter menu has no header.
  const table = getSTContext<TData>();
  const options = $derived(table.options);
  const column = $derived(header?.column);
  const columnDef = $derived(column?.columnDef);

  const allowedColumnFilterOptions = $derived.by(() => {
    const allowed =
      columnDef?.columnFilterModeOptions ?? options.columnFilterModeOptions;
    return rangeVariants.includes(columnDef?.filterVariant as string)
      ? [...rangeModes, ...(allowed ?? [])].filter((option) =>
          rangeModes.includes(option),
        )
      : allowed;
  });

  const internalFilterOptions = $derived(
    stFilterOptions(options.localization).filter((filterOption) =>
      columnDef
        ? isFilterModeForVariant(
            filterOption.option,
            columnDef.filterVariant,
          ) &&
          (allowedColumnFilterOptions == null ||
            allowedColumnFilterOptions.includes(filterOption.option))
        : (!options.globalFilterModeOptions ||
            options.globalFilterModeOptions.includes(filterOption.option)) &&
          ['contains', 'fuzzy', 'startsWith'].includes(filterOption.option),
    ),
  );

  // The column mode name is written onto the column def from
  // `columnFilterFns`, so that slice is read too.
  const filterOption = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return header && columnDef
      ? getColumnFilterFnName(columnDef)
      : table.atoms.globalFilterFn.get();
  });

  const setOpen = (next: boolean) => {
    if (trigger) {
      open = next;
      onOpenChange?.(next);
    } else if (!next) {
      setAnchorEl?.(null);
    }
  };

  const handleSelectFilterMode = (option: ST_FilterOption) => {
    const prevFilterMode = columnDef ? getColumnFilterFnName(columnDef) : '';
    if (!header || !column) {
      table.setGlobalFilterFn(option);
    } else if (option !== prevFilterMode) {
      const currentFilterValue = column.getFilterValue();
      table.setColumnFilterFns((prev) => ({ ...prev, [header.id]: option }));

      if (emptyModes.includes(option)) {
        // Core drops an empty filter value, so the empty modes hold a space.
        if (
          currentFilterValue !== ' ' &&
          !emptyModes.includes(prevFilterMode)
        ) {
          column.setFilterValue(' ');
        }
      } else if (
        columnDef?.filterVariant === 'multi-select' ||
        arrModes.includes(option)
      ) {
        if (
          currentFilterValue instanceof String ||
          (currentFilterValue as ArrayLike<unknown> | undefined)?.length
        ) {
          column.setFilterValue([]);
          setFilterValue?.([]);
        }
      } else if (
        columnDef?.filterVariant?.includes('range') ||
        rangeModes.includes(option)
      ) {
        if (
          !Array.isArray(currentFilterValue) ||
          (!currentFilterValue.every((v) => v === '') &&
            !rangeModes.includes(prevFilterMode))
        ) {
          column.setFilterValue(['', '']);
          setFilterValue?.('');
        }
      } else if (Array.isArray(currentFilterValue)) {
        column.setFilterValue('');
        setFilterValue?.('');
      } else if (
        currentFilterValue === ' ' &&
        emptyModes.includes(prevFilterMode)
      ) {
        column.setFilterValue(undefined);
      }
    }
    setOpen(false);
    onSelect?.();
  };

  const customItems = $derived.by((): ST_Renderable[] | undefined =>
    header && column && columnDef
      ? (columnDef.renderColumnFilterModeMenuItems?.({
          column,
          internalFilterOptions,
          onSelectFilterMode: handleSelectFilterMode,
          table,
        }) ??
        options.renderColumnFilterModeMenuItems?.({
          column,
          internalFilterOptions,
          onSelectFilterMode: handleSelectFilterMode,
          table,
        }))
      : options.renderGlobalFilterModeMenuItems?.({
          internalFilterOptions,
          onSelectFilterMode: handleSelectFilterMode,
          table,
        }),
  );
</script>

{#snippet menuItems()}
  {#if customItems}
    {#each customItems as item, index (index)}
      <ST_Render value={item} />
    {/each}
  {:else}
    {#each internalFilterOptions as { divider, label, option, symbol } (option)}
      <ST_ActionMenuItem
        class={option === filterOption ? 'bg-accent' : undefined}
        {divider}
        icon={symbol}
        {label}
        onSelect={() => handleSelectFilterMode(option)}
      />
    {/each}
  {/if}
{/snippet}

{#if isSubMenu}
  <!-- A submenu aligns to its trigger's edge only. -->
  <DropdownMenu.SubContent {...rest} class={cn('w-max', className)}>
    {@render menuItems()}
  </DropdownMenu.SubContent>
{:else}
  <DropdownMenu.Root bind:open={() => (trigger ? open : !!anchorEl), setOpen}>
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
      onCloseAutoFocus={(event) => {
        if (trigger) return;
        event.preventDefault();
        anchorEl?.focus();
      }}
      side={trigger ? undefined : 'right'}
      {...rest}
      class={cn('w-max', className)}
    >
      {@render menuItems()}
    </DropdownMenu.Content>
  </DropdownMenu.Root>
{/if}
