<script lang="ts" module>
  import { getContext, setContext } from 'svelte';
  import {
    type ST_DensityState,
    type ST_GridLinesState,
    type ST_Localization,
    type ST_RowData,
    type ST_TableInstance,
    type ST_ViewSettingsItemId,
  } from '@/components/ui/shadcn-table/types';

  export type ST_ViewToggleId =
    | 'rowNumbers'
    | 'stickyHeader'
    | 'striped'
    | 'wrapText';

  const internalButtonsKey = Symbol('st-internal-buttons');

  /**
   * Called by the stock `ST_ToolbarInternalButtons` group, which renders the
   * pinned items itself in the toolbar order. Anywhere else
   * `ST_ViewSettingsButton` renders them before its button.
   */
  export const setInsideInternalButtons = () =>
    setContext(internalButtonsKey, true);

  export const getInsideInternalButtons = () =>
    getContext<boolean | undefined>(internalButtonsKey) ?? false;

  /** The view settings rows in panel and toolbar order. */
  export const ST_VIEW_SETTINGS_ITEMS: readonly ST_ViewSettingsItemId[] = [
    'columns',
    'density',
    'wrapText',
    'gridLines',
    'stickyHeader',
    'striped',
    'rowNumbers',
  ];

  /** The view settings rows this table offers: density only with `enableDensityToggle`. */
  export const getViewSettingsItems = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
  ): readonly ST_ViewSettingsItemId[] =>
    table.options.enableDensityToggle === false
      ? ST_VIEW_SETTINGS_ITEMS.filter((id) => id !== 'density')
      : ST_VIEW_SETTINGS_ITEMS;

  export const ST_DENSITY_VALUES: readonly ST_DensityState[] = [
    'compact',
    'comfortable',
    'spacious',
  ];

  export const ST_GRID_LINES_VALUES: readonly ST_GridLinesState[] = [
    'none',
    'rows',
    'columns',
    'all',
  ];

  export const isViewToggle = (
    id: ST_ViewSettingsItemId,
  ): id is ST_ViewToggleId =>
    id === 'rowNumbers' ||
    id === 'stickyHeader' ||
    id === 'striped' ||
    id === 'wrapText';

  /** The row label of a view settings item. */
  export const getViewItemLabel = (
    id: ST_ViewSettingsItemId,
    localization: Required<ST_Localization>,
  ): string =>
    ({
      columns: localization.columns,
      density: localization.density,
      gridLines: localization.gridLines,
      rowNumbers: localization.rowNumbers,
      stickyHeader: localization.stickyHeader,
      striped: localization.alternatingRowColors,
      wrapText: localization.wrapCellText,
    })[id];

  export const getDensityLabel = (
    density: ST_DensityState,
    localization: Required<ST_Localization>,
  ): string =>
    ({
      comfortable: localization.densityComfortable,
      compact: localization.densityCompact,
      spacious: localization.densitySpacious,
    })[density];

  export const getGridLinesLabel = (
    gridLines: ST_GridLinesState,
    localization: Required<ST_Localization>,
  ): string =>
    ({
      all: localization.gridLinesAll,
      columns: localization.gridLinesColumns,
      none: localization.gridLinesNone,
      rows: localization.gridLinesRows,
    })[gridLines];

  /**
   * Sets a view settings switch. Row numbers also pin the `#` column to the
   * start while on.
   */
  export const setViewToggle = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
    id: ST_ViewToggleId,
    value: boolean,
  ) => {
    table.setViewSettings((old) => ({ ...old, [id]: value }));
    if (id !== 'rowNumbers') return;
    const rowNumbersId = 'st-row-numbers';
    table.setColumnPinning(({ end = [], start = [] }) => ({
      end: end.filter((columnId) => columnId !== rowNumbersId),
      start: value
        ? [
            rowNumbersId,
            ...start.filter((columnId) => columnId !== rowNumbersId),
          ]
        : start.filter((columnId) => columnId !== rowNumbersId),
    }));
  };

  const nextValue = <T,>(values: readonly T[], value: T): T =>
    values[(values.indexOf(value) + 1) % values.length] ?? value;
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_ShowHideColumnsMenu from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenu.svelte';
  import ST_ViewItemIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ViewItemIcon.svelte';

  /** The view settings items pinned to the toolbar, as icon buttons in list order. */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  const localization = $derived(table.options.localization);
  const viewSettings = $derived(table.atoms.viewSettings.get());
  const density = $derived(table.atoms.density.get());
  const pinnedItems = $derived(
    getViewSettingsItems(table).filter((id) => viewSettings.pins.includes(id)),
  );
</script>

{#each pinnedItems as id (id)}
  {@const label = getViewItemLabel(id, localization)}
  {#if id === 'columns'}
    <ST_ShowHideColumnsMenu {table}>
      {#snippet trigger(triggerProps)}
        <ST_TooltipButton
          aria-label={localization.showHideColumns}
          size="icon"
          tooltip={localization.showHideColumns}
          variant="ghost"
          {...triggerProps}
        >
          <ST_ViewItemIcon {id} {table} />
        </ST_TooltipButton>
      {/snippet}
    </ST_ShowHideColumnsMenu>
  {:else if isViewToggle(id)}
    {@const on = viewSettings[id]}
    <ST_TooltipButton
      aria-label={label}
      aria-pressed={on}
      onclick={() => setViewToggle(table, id, !on)}
      size="icon"
      tooltip={id === 'wrapText' && on ? localization.singleLineCells : label}
      variant="ghost"
    >
      <ST_ViewItemIcon {id} {table} />
    </ST_TooltipButton>
  {:else}
    {@const isDensity = id === 'density'}
    <ST_TooltipButton
      aria-label={isDensity ? localization.toggleDensity : label}
      onclick={() =>
        isDensity
          ? table.setDensity(nextValue(ST_DENSITY_VALUES, density))
          : table.setViewSettings((old) => ({
              ...old,
              gridLines: nextValue(ST_GRID_LINES_VALUES, old.gridLines),
            }))}
      size="icon"
      tooltip={`${label}: ${
        isDensity
          ? getDensityLabel(density, localization)
          : getGridLinesLabel(viewSettings.gridLines, localization)
      }`}
      variant="ghost"
    >
      <ST_ViewItemIcon {id} {table} />
    </ST_TooltipButton>
  {/if}
{/each}
