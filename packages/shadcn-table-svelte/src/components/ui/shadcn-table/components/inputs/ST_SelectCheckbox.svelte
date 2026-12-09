<script lang="ts" module>
  import {
    type CheckboxProps,
    type RadioProps,
    type ST_CoreTableInstance,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  export interface ST_SelectCheckboxProps<TData extends ST_RowData>
    extends CheckboxProps {
    row?: ST_Row<TData>;
    staticRowIndex?: number;
    table: ST_CoreTableInstance<TData>;
  }
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { Checkbox } from '@/components/ui/checkbox';
  import * as RadioGroup from '@/components/ui/radio-group';
  import { cn } from '@/lib/utils';
  import {
    getIsRowSelected,
    getST_RowSelectionHandler,
    getST_SelectAllHandler,
  } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    row,
    staticRowIndex,
    table,
    ...rest
  }: ST_SelectCheckboxProps<TData> = $props();

  const options = $derived(table.options);
  const isSelectAll = $derived(!row);
  const allMode = $derived(options.selectAllMode === 'all');
  const checked = $derived(
    row
      ? getIsRowSelected({ row, table })
      : allMode
        ? table.getIsAllRowsSelected()
        : table.getIsAllPageRowsSelected(),
  );
  const indeterminate = $derived(
    !checked &&
      (row
        ? row.getIsSomeSelected() && row.getCanSelectSubRows()
        : allMode
          ? table.getIsSomeRowsSelected()
          : table.getIsSomePageRowsSelected()),
  );
  const label = $derived(
    isSelectAll
      ? options.localization.toggleSelectAll
      : options.localization.toggleSelectRow,
  );

  const checkboxProps = $derived({
    ...(row
      ? parseFromValuesOrFunc(options.stSelectCheckboxProps, {
          row,
          staticRowIndex,
          table,
        })
      : parseFromValuesOrFunc(options.stSelectAllCheckboxProps, { table })),
    ...rest,
  } as CheckboxProps);

  const density = $derived(table.atoms.density.get());
  const commonProps = $derived({
    'aria-label': label,
    disabled:
      table.atoms.isLoading.get() ||
      (row && !row.getCanSelect()) ||
      row?.id === 'st-row-create',
    ...checkboxProps,
    class: cn(
      'z-0',
      density === 'compact' ? 'size-4' : 'size-5',
      checkboxProps.class,
    ),
    title: undefined,
  });

  // The click handler selects, with its event for Shift ranges; the parts'
  // change callbacks carry no DOM event.
  const onclick = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    event.stopPropagation();
    // A checked radio stays checked on click, as a native radio does.
    if (!(options.enableMultiRowSelection === false && checked)) {
      if (row) {
        getST_RowSelectionHandler({ row, staticRowIndex, table })(
          event,
          !checked,
        );
      } else {
        getST_SelectAllHandler({ table })(event, !checked);
      }
    }
    (checkboxProps.onclick as ((e: MouseEvent) => void) | undefined)?.(event);
  };
</script>

<ST_Tooltip title={checkboxProps.title ?? label}>
  {#snippet children(tooltipProps)}
    <!-- Body: block-level and as wide as the control, so the grid cell's
         justify-center, or its auto margins in a semantic table cell, centre
         it and the bubble anchors on the control. Header: on the top of the
         line box, never on the baseline. -->
    <span
      {...tooltipProps}
      class={isSelectAll
        ? 'inline-flex align-top'
        : 'mx-auto flex w-fit items-center'}
    >
      {#if options.enableMultiRowSelection === false && row}
        <!-- One RadioGroup per table, around the <table> (ST_Table). -->
        <RadioGroup.Item
          {...commonProps as RadioProps}
          {onclick}
          value={row.id}
        />
      {:else}
        <!-- The part's own toggle writes nowhere, so the box always shows the
             table's state. -->
        <Checkbox
          {...commonProps}
          bind:checked={() => checked, () => {}}
          {indeterminate}
          {onclick}
        />
      {/if}
    </span>
  {/snippet}
</ST_Tooltip>
