<script lang="ts" module>
  import {
    type ST_Column,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { resetFilterMode } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';

  /** Clears a column's filter value and mode and removes its chip. */
  export const removeFilterChip = <TData extends ST_RowData>(
    column: ST_Column<TData>,
  ) => {
    column.setFilterValue(undefined);
    resetFilterMode(column);
    column.table.setFilterChips((old) => ({
      columnIds: old.columnIds.filter((id) => id !== column.id),
      openAnchor: old.openColumnId === column.id ? null : old.openAnchor,
      openColumnId: old.openColumnId === column.id ? null : old.openColumnId,
    }));
  };
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import {
    getColumnLabel,
    getFilterModeOptions,
    isEmptyFilterMode,
  } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';
  import ST_TableHeadCellFilterContainer from '@/components/ui/shadcn-table/components/head/ST_TableHeadCellFilterContainer.svelte';
  import ST_FilterModeMenu from '@/components/ui/shadcn-table/components/toolbar/ST_FilterModeMenu.svelte';

  /**
   * The value editor every filter entry point shows: the column name with the
   * filter mode picker, the column's filter input and "Remove filter".
   */
  let {
    column,
    onBack,
    onRemoved,
    table,
  }: {
    column: ST_Column<TData>;
    /** Shows a back button to the column list. */
    onBack?: () => void;
    /** Called after "Remove filter" dropped the value and the chip. */
    onRemoved?: () => void;
    table: ST_TableInstance<TData>;
  } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);
  const header = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    table.atoms.columnVisibility.get();
    return table
      .getFlatHeaders()
      .find((candidate) => candidate.column.id === column.id);
  });
  const hasModes = $derived(getFilterModeOptions(column).length > 0);
  const emptyMode = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return hasModes && isEmptyFilterMode(header?.column ?? column);
  });
</script>

<div
  class="flex min-h-6 items-center gap-1 px-0.5 text-xs text-muted-foreground"
>
  {#if onBack}
    <Button
      aria-label={localization.backToColumns}
      onclick={onBack}
      size="icon-xs"
      type="button"
      variant="ghost"
    >
      <icons.ChevronLeftIcon class="rtl:rotate-180" />
    </Button>
  {/if}
  <span>{getColumnLabel(column)}</span>
  {#if hasModes}
    <ST_FilterModeMenu column={header?.column ?? column} />
  {/if}
</div>
{#if emptyMode}
  <!-- An empty mode takes no value. -->
{:else if header}
  <ST_TableHeadCellFilterContainer {header} open />
{:else}
  <p class="px-0.5 text-xs text-muted-foreground">
    {localization.showColumnToEditFilter}
  </p>
{/if}
<Button
  class="justify-start"
  onclick={() => {
    removeFilterChip(header?.column ?? column);
    onRemoved?.();
  }}
  size="sm"
  type="button"
  variant="ghost"
>
  <icons.DeleteIcon />
  {localization.removeFilter}
</Button>
