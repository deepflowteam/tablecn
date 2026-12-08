<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import { Spinner } from '@/components/ui/spinner';
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';

  let {
    row,
    variant = 'icon',
    ...rest
  }: DivProps & {
    row: ST_Row<TData>;
    variant?: 'icon' | 'text';
  } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);
  const localization = $derived(options.localization);

  const isCreating = $derived(table.atoms.creatingRow.get()?.id === row.id);
  const isEditing = $derived(table.atoms.editingRow.get()?.id === row.id);
  const isSaving = $derived(!!table.atoms.isSaving.get());

  const handleCancel = () => {
    if (table.atoms.creatingRow.get()?.id === row.id) {
      options.onCreatingRowCancel?.({ row, table });
      table.setCreatingRow(null);
    } else if (table.atoms.editingRow.get()?.id === row.id) {
      options.onEditingRowCancel?.({ row, table });
      table.setEditingRow(null);
    }
    row._valuesCache = {} as ST_Row<TData>['_valuesCache'];
  };

  const handleSubmitRow = () => {
    const valuesCache = row._valuesCache as Record<string, unknown>;
    Object.values(table.refs.editInputRefs.current ?? {})
      .filter((input) => row.id === input?.name?.split('_')?.[0])
      .forEach((input) => {
        if (
          input.value !== undefined &&
          Object.hasOwn(valuesCache, input.name)
        ) {
          valuesCache[input.name] = input.value;
        }
      });
    if (table.atoms.creatingRow.get()?.id === row.id) {
      options.onCreatingRowSave?.({
        exitCreatingMode: () => table.setCreatingRow(null),
        row,
        table,
        values: row._valuesCache,
      });
    } else if (table.atoms.editingRow.get()?.id === row.id) {
      options.onEditingRowSave?.({
        exitEditingMode: () => table.setEditingRow(null),
        row,
        table,
        values: row._valuesCache,
      });
    }
  };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the handler only keeps a click on the buttons from reaching the row) -->
<div
  class={cn('flex gap-3', rest.class)}
  onclick={(event) => event.stopPropagation()}
>
  {#if variant === 'icon'}
    <ST_TooltipButton
      aria-label={localization.cancel}
      onclick={handleCancel}
      size="icon"
      tooltip={localization.cancel}
      type="button"
      variant="ghost"
    >
      <options.icons.CancelIcon />
    </ST_TooltipButton>
    {#if (isCreating && options.onCreatingRowSave) || (isEditing && options.onEditingRowSave)}
      <ST_TooltipButton
        aria-label={localization.save}
        disabled={isSaving}
        onclick={handleSubmitRow}
        size="icon"
        tooltip={localization.save}
        type="button"
        variant="ghost"
      >
        {#if isSaving}
          <Spinner />
        {:else}
          <options.icons.SaveIcon />
        {/if}
      </ST_TooltipButton>
    {/if}
  {:else}
    <Button onclick={handleCancel} type="button" variant="ghost">
      {localization.cancel}
    </Button>
    <Button disabled={isSaving} onclick={handleSubmitRow} type="button">
      {#if isSaving}
        <Spinner />
      {/if}
      {localization.save}
    </Button>
  {/if}
</div>
