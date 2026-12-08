<script lang="ts" module>
  import {
    type ST_ColumnFiltersState,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { resetFilterMode } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';

  /**
   * The columns that show a chip: the slice's ids in the order added, then any
   * column with a filter value the slice does not list yet.
   */
  export const getFilterChipIds = (
    columnIds: readonly string[],
    columnFilters: ST_ColumnFiltersState,
  ): string[] => [
    ...columnIds,
    ...columnFilters
      .map((filter) => filter.id)
      .filter((id) => !columnIds.includes(id)),
  ];

  /** Clears every column filter value and mode and removes every chip. */
  export const clearFilterChips = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
  ) => {
    const { columnIds } = table.atoms.filterChips.get();
    const ids = getFilterChipIds(columnIds, table.atoms.columnFilters.get());
    table
      .getAllLeafColumns()
      .filter((column) => ids.includes(column.id))
      .forEach((column) => resetFilterMode(column));
    table.resetColumnFilters(true);
    table.setFilterChips({
      columnIds: [],
      openAnchor: null,
      openColumnId: null,
    });
  };
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import { Button } from '@/components/ui/button';
  import ST_FilterChip from '@/components/ui/shadcn-table/components/toolbar/ST_FilterChip.svelte';
  import ST_FilterPickerPopover from '@/components/ui/shadcn-table/components/toolbar/ST_FilterPickerPopover.svelte';
  import { flashST_Highlight } from '@/components/ui/shadcn-table/hooks/useST_ColumnFlip.svelte';

  /**
   * The chips mode filter row: one chip per filtered column, "+ Filter" and
   * "Clear filters". A custom `renderTopToolbar` can render it; the editor the
   * column menu opens on a header is `ST_HeaderFilterEditor`.
   */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  const filterChips = $derived(table.atoms.filterChips.get());
  const chipIds = $derived(
    getFilterChipIds(filterChips.columnIds, table.atoms.columnFilters.get()),
  );
  const chips = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    const leafColumns = table.getAllLeafColumns();
    return chipIds.flatMap(
      (id) => leafColumns.find((column) => column.id === id) ?? [],
    );
  });
  const hasSort = $derived(table.atoms.sorting.get().length > 0);

  // A value set from initialState, controlled state or the header joins the
  // slice, so its chip keeps its place once the value is cleared.
  const missingKey = $derived(
    chipIds.filter((id) => !filterChips.columnIds.includes(id)).join('\n'),
  );
  $effect(() => {
    if (!missingKey) return;
    const ids = missingKey.split('\n');
    untrack(() =>
      table.setFilterChips((old) => ({
        ...old,
        columnIds: [
          ...old.columnIds,
          ...ids.filter((id) => !old.columnIds.includes(id)),
        ],
      })),
    );
  });

  // Every entry point but a chip click flashes the chip it opened.
  $effect(() => {
    const { openAnchor, openColumnId } = filterChips;
    if (!openColumnId || (openAnchor !== 'toolbar' && openAnchor !== 'header'))
      return;
    const chip = table.refs.topToolbarRef.current?.querySelector<HTMLElement>(
      `[data-filter-chip="${CSS.escape(openColumnId)}"]`,
    );
    if (chip) flashST_Highlight(chip);
  });
</script>

{#each chips as column (column.id)}
  <ST_FilterChip
    {column}
    open={filterChips.openAnchor === 'chip' &&
      filterChips.openColumnId === column.id}
    {table}
  />
{/each}
{#if chips.length > 0 || (table.options.enableSortPopover && hasSort)}
  <ST_FilterPickerPopover {table} variant="pill" />
{/if}
{#if chips.length > 0}
  <Button
    onclick={() => clearFilterChips(table)}
    size="sm"
    type="button"
    variant="ghost"
  >
    <table.options.icons.CloseIcon />
    {table.options.localization.clearFilters}
  </Button>
{/if}
