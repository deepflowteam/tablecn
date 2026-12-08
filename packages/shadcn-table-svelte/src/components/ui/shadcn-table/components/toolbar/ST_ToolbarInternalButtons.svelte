<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_ShowHideColumnsButton from '@/components/ui/shadcn-table/components/buttons/ST_ShowHideColumnsButton.svelte';
  import ST_ToggleDensePaddingButton from '@/components/ui/shadcn-table/components/buttons/ST_ToggleDensePaddingButton.svelte';
  import ST_ToggleFiltersButton from '@/components/ui/shadcn-table/components/buttons/ST_ToggleFiltersButton.svelte';
  import ST_ToggleFullScreenButton from '@/components/ui/shadcn-table/components/buttons/ST_ToggleFullScreenButton.svelte';
  import ST_ToggleGlobalFilterButton from '@/components/ui/shadcn-table/components/buttons/ST_ToggleGlobalFilterButton.svelte';
  import ST_FilterPickerButton from '@/components/ui/shadcn-table/components/toolbar/ST_FilterPickerButton.svelte';
  import ST_SortPopover from '@/components/ui/shadcn-table/components/toolbar/ST_SortPopover.svelte';
  import ST_ViewSettingsButton from '@/components/ui/shadcn-table/components/toolbar/ST_ViewSettingsButton.svelte';
  import ST_ViewSettingsItems, {
    setInsideInternalButtons,
  } from '@/components/ui/shadcn-table/components/toolbar/ST_ViewSettingsItems.svelte';

  let {
    class: className,
    table,
    ...rest
  }: DivProps & { table: ST_TableInstance<TData> } = $props();

  setInsideInternalButtons();

  const options = $derived(table.options);
  const hasColumnFilters = $derived(
    options.enableFilters && options.enableColumnFilters,
  );
  const customActions = $derived(
    options.renderToolbarInternalActions?.({ table }),
  );
</script>

<!-- Each built-in button fades and zooms in once, when it mounts. -->
<div
  {...rest}
  class={cn(
    'z-3 flex h-9 shrink-0 items-center gap-0.5 self-start',
    !options.renderToolbarInternalActions &&
      '*:animate-in *:duration-200 *:fade-in *:zoom-in-75 motion-reduce:*:animate-none',
    className,
  )}
>
  {#if customActions != null}
    <ST_Render value={customActions} />
  {:else}
    {#if options.enableFilters && options.enableGlobalFilter && !options.initialState?.showGlobalFilter}
      <ST_ToggleGlobalFilterButton {table} />
    {/if}
    {#if hasColumnFilters && options.columnFilterDisplayMode === 'chips'}
      <ST_FilterPickerButton {table} />
    {/if}
    {#if hasColumnFilters && options.columnFilterDisplayMode === 'subheader'}
      <ST_ToggleFiltersButton {table} />
    {/if}
    {#if options.enableSorting && options.enableSortPopover === true}
      <ST_SortPopover {table} />
    {/if}
    {#if options.enableViewSettings === true}
      <ST_ViewSettingsItems {table} />
    {:else}
      {#if options.enableHiding || options.enableColumnOrdering || options.enableColumnPinning}
        <ST_ShowHideColumnsButton {table} />
      {/if}
      {#if options.enableDensityToggle}
        <ST_ToggleDensePaddingButton {table} />
      {/if}
    {/if}
    {#if options.enableFullScreenToggle}
      <ST_ToggleFullScreenButton {table} />
    {/if}
    {#if options.enableViewSettings === true}
      <ST_ViewSettingsButton {table} />
    {/if}
  {/if}
</div>
