<script lang="ts" generics="TData extends ST_RowData">
  import { tick, untrack } from 'svelte';
  import { Button } from '@/components/ui/button';
  import * as Popover from '@/components/ui/popover';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_ColumnPicker from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnPicker.svelte';
  import {
    clearFilterChips,
    getFilterChipIds,
  } from '@/components/ui/shadcn-table/components/toolbar/ST_FilterChips.svelte';
  import ST_FilterEditor from '@/components/ui/shadcn-table/components/toolbar/ST_FilterEditor.svelte';
  import {
    closeFilterEditor,
    filterEditorClassName,
    focusFilterInput,
  } from '@/components/ui/shadcn-table/components/toolbar/ST_HeaderFilterEditor.svelte';

  const pickerClassName =
    'max-h-[min(24rem,var(--bits-popover-content-available-height))] w-65 gap-0 overflow-hidden p-0';

  /**
   * The "Filter by..." column list behind "+ Filter" and the toolbar filter
   * button. Picking a column adds its chip and swaps the popover to the
   * column's value editor in place.
   */
  let {
    table,
    variant,
  }: {
    table: ST_TableInstance<TData>;
    variant: 'icon' | 'pill';
  } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);

  let open = $state(false);
  let editingId = $state<string | null>(null);

  const leafColumns = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return table.getAllLeafColumns();
  });
  const chipIds = $derived(
    getFilterChipIds(
      table.atoms.filterChips.get().columnIds,
      table.atoms.columnFilters.get(),
    ),
  );
  const hasChips = $derived(
    leafColumns.some((column) => chipIds.includes(column.id)),
  );
  const editingColumn = $derived(
    editingId
      ? leafColumns.find((column) => column.id === editingId)
      : undefined,
  );
  const columns = $derived(
    leafColumns.filter(
      (column) => column.getCanFilter() && !chipIds.includes(column.id),
    ),
  );

  // The editor's input takes focus once per opened column: a filter write
  // must not pull focus back to the first input.
  $effect(() => {
    const id = editingId;
    if (!id) return;
    untrack(() => {
      void tick().then(() => focusFilterInput(table, id));
    });
  });

  // Reset on open, not on close, so the editor does not swap back to the list
  // while the popover fades out.
  const handleOpenChange = (next: boolean) => {
    if (next) editingId = null;
    open = next;
    if (!next && table.atoms.filterChips.get().openAnchor === 'toolbar') {
      closeFilterEditor(table);
    }
  };
</script>

<Popover.Root bind:open={() => open, handleOpenChange}>
  <Popover.Trigger>
    {#snippet child({ props })}
      {#if variant === 'pill'}
        <Button {...props} size="sm" type="button" variant="ghost">
          <icons.AddIcon />
          {localization.addFilter}
        </Button>
      {:else}
        <ST_TooltipButton
          aria-label={localization.filter}
          {...props}
          size="icon"
          tooltip={localization.filter}
          type="button"
          variant={hasChips ? 'secondary' : 'ghost'}
        >
          <icons.FilterListIcon />
        </ST_TooltipButton>
      {/if}
    {/snippet}
  </Popover.Trigger>
  <Popover.Content
    align={variant === 'icon' ? 'end' : 'start'}
    class={editingColumn
      ? filterEditorClassName(editingColumn)
      : pickerClassName}
    sideOffset={8}
  >
    {#if editingColumn}
      <ST_FilterEditor
        column={editingColumn}
        onBack={() => {
          editingId = null;
          closeFilterEditor(table);
        }}
        onRemoved={() => handleOpenChange(false)}
        {table}
      />
    {:else}
      <ST_ColumnPicker
        {columns}
        onPick={(column) => {
          table.setFilterChips((old) => ({
            columnIds: old.columnIds.includes(column.id)
              ? old.columnIds
              : [...old.columnIds, column.id],
            openAnchor: 'toolbar',
            openColumnId: column.id,
          }));
          editingId = column.id;
        }}
        placeholder={localization.filterBy}
        {table}
      >
        {#snippet trailing()}
          {#if hasChips}
            <div class="shrink-0 border-t p-1">
              <Button
                class="w-full justify-start"
                onclick={() => {
                  handleOpenChange(false);
                  clearFilterChips(table);
                }}
                size="sm"
                type="button"
                variant="ghost"
              >
                <icons.DeleteIcon />
                {localization.deleteAllFilters}
              </Button>
            </div>
          {/if}
        {/snippet}
      </ST_ColumnPicker>
    {/if}
  </Popover.Content>
</Popover.Root>
