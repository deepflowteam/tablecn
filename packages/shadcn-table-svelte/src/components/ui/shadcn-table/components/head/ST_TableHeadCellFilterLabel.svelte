<script lang="ts" generics="TData extends ST_RowData">
  import { tick } from 'svelte';
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import * as Popover from '@/components/ui/popover';
  import { cn } from '@/lib/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';
  import ST_TableHeadCellFilterContainer from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellFilterContainer.svelte';
  import {
    type ButtonProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterInfo } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { useDropdownOptions } from '@/components/ui/shadcn-table/hooks/useDropdownOptions';
  import {
    getFilterFocusTarget,
    getValueAndLabel,
  } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    class: className,
    header,
    ...rest
  }: ButtonProps & { header: ST_Header<TData> } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const localization = $derived(options.localization);
  const displayMode = $derived(options.columnFilterDisplayMode);
  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);

  const filterValue = $derived(
    column.getFilterValue() as [string, string] | string,
  );
  const info = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    table.atoms.globalFilter.get();
    return getColumnFilterInfo({ header, table });
  });
  const dropdownOptions = $derived(useDropdownOptions({ header, table }));

  let open = $state(false);

  const getSelectLabel = (index?: number) =>
    getValueAndLabel(
      dropdownOptions?.find(
        (option) =>
          getValueAndLabel(option).value ===
          (index !== undefined ? filterValue[index] : filterValue),
      ),
    ).label;

  const isFilterActive = $derived(
    (Array.isArray(filterValue) && filterValue.some(Boolean)) ||
      (!!filterValue && !Array.isArray(filterValue)),
  );

  const filterTooltip = $derived(
    displayMode === 'popover' && !isFilterActive
      ? localization.filterByColumn?.replace(
          '{column}',
          String(columnDef.header),
        )
      : localization.filteringByColumn
          .replace('{column}', String(columnDef.header))
          .replace(
            '{filterType}',
            info.currentFilterOption
              ? (localization[
                  `filter${
                    info.currentFilterOption.charAt(0).toUpperCase() +
                    info.currentFilterOption.slice(1)
                  }` as keyof typeof localization
                ] as string)
              : '',
          )
          .replace(
            '{filterValue}',
            `"${
              Array.isArray(filterValue)
                ? (filterValue as [string, string])
                    .map((value, index) =>
                      info.isMultiSelectFilter ? getSelectLabel(index) : value,
                    )
                    .join(
                      `" ${info.isRangeFilter ? localization.and : localization.or} "`,
                    )
                : info.isSelectFilter
                  ? getSelectLabel()
                  : (filterValue as string)
            }"`,
          )
          .replace('" "', ''),
  );

  const showLabel = $derived(
    displayMode === 'popover' ||
      (!!filterValue && !info.isRangeFilter) ||
      (!!info.isRangeFilter && (!!filterValue?.[0] || !!filterValue?.[1])),
  );

  // Shows the column filters and focuses the column's input once it renders.
  const handleShowColumnFilters = async (event: MouseEvent) => {
    event.stopPropagation();
    table.setShowColumnFilters(true);
    await tick();
    const target = getFilterFocusTarget(table, column.id);
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
  };

  const buttonProps = $derived<Record<string, unknown>>({
    size: 'icon-xs',
    type: 'button',
    variant: 'ghost',
    ...rest,
    class: cn(
      'size-6 align-middle transition-all duration-150 ease-in-out',
      isFilterActive ? 'opacity-100' : 'opacity-30 hover:opacity-100',
      className,
    ),
  });
</script>

<!-- Chips show the filter in the toolbar instead. -->
{#if displayMode !== 'chips' && showLabel}
  <span class="flex-none animate-in duration-150 fade-in zoom-in-75">
    {#if displayMode === 'popover'}
      <Popover.Root bind:open>
        <ST_Tooltip side="top" title={filterTooltip}>
          {#snippet children(tooltipProps)}
            <Popover.Trigger>
              {#snippet child({ props })}
                <Button
                  {...mergeProps(buttonProps, tooltipProps, props, {
                    onclick: (event: MouseEvent) => event.stopPropagation(),
                  }) as ButtonProps}
                >
                  <options.icons.FilterAltIcon class="size-4" />
                </Button>
              {/snippet}
            </Popover.Trigger>
          {/snippet}
        </ST_Tooltip>
        <Popover.Content
          align="center"
          class="w-auto"
          onclick={(event: MouseEvent) => event.stopPropagation()}
          onOpenAutoFocus={(event) => {
            const input = table.refs.filterInputRefs.current?.[`${column.id}-0`];
            if (!input) return;
            event.preventDefault();
            input.focus();
            if (input instanceof HTMLInputElement) input.select();
          }}
          side="top"
        >
          <!-- Enter closes the popover; in the capture phase, because the
               filter inputs keep their keys from bubbling. -->
          <!-- svelte-ignore a11y_no_static_element_interactions (the keys come from the inputs inside) -->
          <div
            onkeydowncapture={(event) => {
              if (event.key !== 'Enter') return;
              // Without its keypress, the key does not press the trigger the
              // focus returns to.
              event.preventDefault();
              open = false;
            }}
          >
            <ST_TableHeadCellFilterContainer {header} />
          </div>
        </Popover.Content>
      </Popover.Root>
    {:else}
      <ST_Tooltip side="top" title={filterTooltip}>
        {#snippet children(tooltipProps)}
          <Button
            {...mergeProps(buttonProps, tooltipProps, {
              onclick: handleShowColumnFilters,
            }) as ButtonProps}
          >
            <options.icons.FilterAltIcon class="size-4" />
          </Button>
        {/snippet}
      </ST_Tooltip>
    {/if}
  </span>
{/if}
