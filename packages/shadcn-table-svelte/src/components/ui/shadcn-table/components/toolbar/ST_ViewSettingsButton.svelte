<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import * as Popover from '@/components/ui/popover';
  import * as Select from '@/components/ui/select';
  import { Separator } from '@/components/ui/separator';
  import { Switch } from '@/components/ui/switch';
  import {
    type ST_DensityState,
    type ST_GridLinesState,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_ShowHideColumnsMenu from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenu.svelte';
  import ST_ViewItemIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ViewItemIcon.svelte';
  import ST_ViewSettingsItems, {
    getDensityLabel,
    getGridLinesLabel,
    getInsideInternalButtons,
    getViewItemLabel,
    getViewSettingsItems,
    isViewToggle,
    ST_DENSITY_VALUES,
    ST_GRID_LINES_VALUES,
    setViewToggle,
  } from '@/components/ui/shadcn-table/components/toolbar/ST_ViewSettingsItems.svelte';
  import { resetST_View } from '@/components/ui/shadcn-table/hooks/useST_ViewPersistence.svelte';

  /**
   * The view settings button and panel: one row per setting with a pin
   * toggle that places it in the toolbar, and "Reset view".
   */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);
  const viewSettings = $derived(table.atoms.viewSettings.get());
  const density = $derived(table.atoms.density.get());
  const shownColumns = $derived(
    table
      .getAllLeafColumns()
      .filter(
        (column) =>
          column.columnDef.columnDefType !== 'display' && column.getIsVisible(),
      ).length,
  );
  const insideInternalButtons = getInsideInternalButtons();
</script>

{#if !insideInternalButtons}
  <ST_ViewSettingsItems {table} />
{/if}
<Popover.Root>
  <Popover.Trigger>
    {#snippet child({ props })}
      <ST_TooltipButton
        aria-label={localization.viewSettings}
        size="icon"
        tooltip={localization.viewSettings}
        variant="ghost"
        {...props}
      >
        <icons.SettingsIcon />
      </ST_TooltipButton>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content align="end" class="w-80 gap-0 p-1" sideOffset={8}>
    {#each getViewSettingsItems(table) as id (id)}
      {@const label = getViewItemLabel(id, localization)}
      {@const pinned = viewSettings.pins.includes(id)}
      {@const pinLabel = pinned
        ? localization.unpinFromToolbar
        : localization.pinToToolbar}
      <div class="flex min-h-9 items-center gap-2 ps-2" data-view-setting={id}>
        <ST_ViewItemIcon
          class="size-4 shrink-0 text-muted-foreground"
          {id}
          {table}
        />
        <span class="flex-1 text-sm">{label}</span>
        {#if id === 'columns'}
          <ST_ShowHideColumnsMenu {table}>
            {#snippet trigger(triggerProps)}
              <Button
                aria-label={label}
                size="sm"
                variant="ghost"
                {...triggerProps}
              >
                {localization.columnsShown.replace('{n}', `${shownColumns}`)}
                <icons.ChevronRightIcon class="rtl:rotate-180" />
              </Button>
            {/snippet}
          </ST_ShowHideColumnsMenu>
        {:else if id === 'density'}
          <Select.Root
            onValueChange={(value) =>
              table.setDensity(value as ST_DensityState)}
            type="single"
            value={density}
          >
            <Select.Trigger aria-label={label} size="sm">
              {getDensityLabel(density, localization)}
            </Select.Trigger>
            <Select.Content align="end">
              {#each ST_DENSITY_VALUES as value (value)}
                <Select.Item
                  label={getDensityLabel(value, localization)}
                  {value}
                />
              {/each}
            </Select.Content>
          </Select.Root>
        {:else if id === 'gridLines'}
          <Select.Root
            onValueChange={(value) =>
              table.setViewSettings((old) => ({
                ...old,
                gridLines: value as ST_GridLinesState,
              }))}
            type="single"
            value={viewSettings.gridLines}
          >
            <Select.Trigger aria-label={label} size="sm">
              {getGridLinesLabel(viewSettings.gridLines, localization)}
            </Select.Trigger>
            <Select.Content align="end">
              {#each ST_GRID_LINES_VALUES as value (value)}
                <Select.Item
                  label={getGridLinesLabel(value, localization)}
                  {value}
                />
              {/each}
            </Select.Content>
          </Select.Root>
        {:else if isViewToggle(id)}
          <Switch
            aria-label={label}
            bind:checked={
              () => viewSettings[id],
              (checked) => setViewToggle(table, id, checked)
            }
            size="sm"
          />
        {/if}
        <ST_TooltipButton
          aria-label={`${pinLabel}: ${label}`}
          aria-pressed={pinned}
          onclick={() =>
            table.setViewSettings((old) => ({
              ...old,
              pins: old.pins.includes(id)
                ? old.pins.filter((pin) => pin !== id)
                : [...old.pins, id],
            }))}
          size="icon-sm"
          tooltip={pinLabel}
          variant="ghost"
        >
          {#key pinned}
            {@const PinIcon = pinned ? icons.PushPinIcon : icons.PushPinOffIcon}
            <PinIcon
              class="animate-in duration-200 fade-in zoom-in-75 motion-reduce:animate-none"
            />
          {/key}
        </ST_TooltipButton>
      </div>
    {/each}
    <Separator class="my-1" />
    <Button
      class="justify-start"
      onclick={() => resetST_View(table)}
      variant="ghost"
    >
      <icons.RestartAltIcon />
      {localization.resetView}
    </Button>
  </Popover.Content>
</Popover.Root>
