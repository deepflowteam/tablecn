<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterInfo } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import ST_FilterTextField from '@/components/ui/shadcn-table/components/inputs/ST_FilterTextField.svelte';

  let {
    class: className,
    header,
    ...rest
  }: DivProps & { header: ST_Header<TData> } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const columnDef = $derived(header.column.columnDef);
  const info = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return getColumnFilterInfo({ header, table });
  });
  const isDateRange = $derived(info.isDateFilter && !columnDef.Filter);

  // The Min field carries the mode button; the caption spans both fields.
  const showFilterModeCaption = $derived(
    !!(
      !columnDef.Filter &&
      options.columnFilterDisplayMode !== 'chips' &&
      options.enableColumnFilterModes &&
      columnDef.enableColumnFilterModes !== false &&
      (info.allowedColumnFilterOptions === undefined ||
        !!info.allowedColumnFilterOptions?.length)
    ),
  );
</script>

<!-- Min and Max stay side by side at every column size, each track keeping
     its input's min width; a narrower column clips them. A date, date and
     time or time range is one range picker in one track. -->
<div {...rest} class={cn('flex flex-col', className)}>
  <div
    class={cn(
      'grid grid-cols-[1fr_1fr] items-start gap-2',
      isDateRange && 'grid-cols-1',
    )}
  >
    {#if isDateRange}
      <ST_FilterTextField {header} />
    {:else}
      {#each [0, 1] as rangeFilterIndex (rangeFilterIndex)}
        <ST_FilterTextField {header} {rangeFilterIndex} />
      {/each}
    {/if}
  </div>
  {#if showFilterModeCaption}
    <p
      class="mt-1.5 block text-xs leading-[0.8rem] whitespace-nowrap text-muted-foreground"
    >
      {options.localization.filterMode.replace(
        '{filterType}',
        options.localization[
          `filter${
            info.currentFilterOption?.charAt(0)?.toUpperCase() +
            info.currentFilterOption?.slice(1)
          }` as keyof typeof options.localization
        ] as string,
      )}
    </p>
  {/if}
</div>
