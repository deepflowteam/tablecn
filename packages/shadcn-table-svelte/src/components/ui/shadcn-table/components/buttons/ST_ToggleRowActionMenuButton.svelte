<script lang="ts" generics="TData extends ST_RowData">
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_Cell,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_EditActionButtons from '@/components/ui/shadcn-table/components/buttons/ST_EditActionButtons.svelte';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_RowActionMenu from '@/components/ui/shadcn-table/components/menus/ST_RowActionMenu.svelte';

  let {
    cell,
    row,
    staticRowIndex,
    ...rest
  }: ButtonProps & {
    cell: ST_Cell<TData>;
    row: ST_Row<TData>;
    staticRowIndex?: number;
  } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);
  const localization = $derived(options.localization);

  let menuOpen = $state(false);

  const showEditActionButtons = $derived(
    (table.atoms.creatingRow.get()?.id === row.id &&
      options.createDisplayMode === 'row') ||
      (table.atoms.editingRow.get()?.id === row.id &&
        options.editDisplayMode === 'row'),
  );

  const handleStartEditMode = (event: Event) => {
    event.stopPropagation();
    table.setEditingRow(row);
    menuOpen = false;
  };

  const hasMenuItems = $derived(
    !!options.renderRowActionMenuItems?.({
      closeMenu: () => (menuOpen = false),
      row,
      staticRowIndex,
      table,
    })?.length,
  );
</script>

{#if options.renderRowActions && !showEditActionButtons}
  <ST_Render
    value={options.renderRowActions({ cell, row, staticRowIndex, table })}
  />
{:else if showEditActionButtons}
  <ST_EditActionButtons {row} />
{:else if !options.renderRowActionMenuItems && parseFromValuesOrFunc(options.enableEditing, row) && ['modal', 'row'].includes(options.editDisplayMode!)}
  <ST_Tooltip side="right" title={localization.edit}>
    {#snippet children(tooltipProps)}
      <Button
        {...mergeProps(
          {
            'aria-label': localization.edit,
            onclick: handleStartEditMode,
            size: 'icon',
            type: 'button',
            variant: 'ghost',
          },
          rest,
          tooltipProps,
          { class: cn('ms-2.5', rest.class) },
        ) as ButtonProps}
      >
        <options.icons.EditIcon />
      </Button>
    {/snippet}
  </ST_Tooltip>
{:else if hasMenuItems}
  <ST_RowActionMenu
    bind:open={menuOpen}
    handleEdit={handleStartEditMode}
    {row}
    {staticRowIndex}
  >
    {#snippet trigger(triggerProps)}
      <ST_TooltipButton
        aria-haspopup="menu"
        aria-label={localization.rowActions}
        onclick={(event) => event.stopPropagation()}
        size="icon-sm"
        tooltip={localization.rowActions}
        type="button"
        variant="ghost"
        {...rest}
        {...triggerProps}
        class={cn('ms-2.5', rest.class)}
      >
        <options.icons.MoreHorizIcon />
      </ST_TooltipButton>
    {/snippet}
  </ST_RowActionMenu>
{/if}
