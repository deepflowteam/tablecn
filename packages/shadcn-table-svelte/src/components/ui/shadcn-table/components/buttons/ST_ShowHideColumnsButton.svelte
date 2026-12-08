<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ButtonProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_ShowHideColumnsMenu from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenu.svelte';

  let {
    table,
    ...rest
  }: ButtonProps & { table: ST_TableInstance<TData> } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);
</script>

<ST_ShowHideColumnsMenu {table}>
  {#snippet trigger(triggerProps)}
    <ST_TooltipButton
      aria-label={localization.showHideColumns}
      size="icon"
      tooltip={rest.title ?? localization.showHideColumns}
      variant="ghost"
      {...rest}
      {...triggerProps}
      title={undefined}
    >
      <icons.ViewColumnIcon />
    </ST_TooltipButton>
  {/snippet}
</ST_ShowHideColumnsMenu>
