<script lang="ts" module>
  import {
    type CheckboxProps,
    type ST_Column,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  export interface ST_FilterCheckboxProps<TData extends ST_RowData>
    extends CheckboxProps {
    column: ST_Column<TData>;
  }
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { Checkbox } from '@/components/ui/checkbox';
  import { Label } from '@/components/ui/label';
  import { cn } from '@/lib/utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let { column, ...rest }: ST_FilterCheckboxProps<TData> = $props();

  const table = $derived(column.table);
  const columnDef = $derived(column.columnDef);
  const density = $derived(table.atoms.density.get());
  const filterValue = $derived(column.getFilterValue());

  const checkboxProps = $derived({
    ...parseFromValuesOrFunc(table.options.stFilterCheckboxProps, {
      column,
      table,
    }),
    ...parseFromValuesOrFunc(columnDef.stFilterCheckboxProps, {
      column,
      table,
    }),
    ...rest,
  } as CheckboxProps);

  const filterLabel = $derived(
    checkboxProps.title ??
      table.options.localization.filterByColumn?.replace(
        '{column}',
        columnDef.header,
      ),
  );

  // Unset, then true, then false, then unset again.
  const cycle = () =>
    column.setFilterValue(
      filterValue === undefined
        ? 'true'
        : filterValue === 'true'
          ? 'false'
          : undefined,
    );
</script>

<ST_Tooltip title={filterLabel}>
  {#snippet children(tooltipProps)}
    <Label
      {...tooltipProps}
      class="flex h-8 items-center gap-2 text-sm font-normal text-muted-foreground"
    >
      <!-- The part's own toggle writes nowhere: the box shows the filter value. -->
      <Checkbox
        {...checkboxProps}
        bind:checked={() => filterValue === 'true', () => {}}
        class={cn(
          density === 'compact' ? 'size-4' : 'size-5',
          filterValue === undefined &&
            'border-muted-foreground bg-muted-foreground text-background dark:bg-muted-foreground',
          checkboxProps.class,
        )}
        bind:indeterminate={() => filterValue === undefined, () => {}}
        onCheckedChange={(checked) => {
          cycle();
          checkboxProps.onCheckedChange?.(checked);
        }}
        onclick={(event) => {
          event.stopPropagation();
          checkboxProps.onclick?.(event);
        }}
        title={undefined}
      />
      {filterLabel}
    </Label>
  {/snippet}
</ST_Tooltip>
