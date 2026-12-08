<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ButtonProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';

  let {
    table,
    ...rest
  }: ButtonProps & { table: ST_TableInstance<TData> } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);
  const showColumnFilters = $derived(table.atoms.showColumnFilters.get());
</script>

<ST_TooltipButton
  aria-label={localization.showHideFilters}
  onclick={() => table.setShowColumnFilters(!showColumnFilters)}
  size="icon"
  tooltip={rest.title ?? localization.showHideFilters}
  variant="ghost"
  {...rest}
  title={undefined}
>
  {#if showColumnFilters}
    <icons.FilterListOffIcon />
  {:else}
    <icons.FilterListIcon />
  {/if}
</ST_TooltipButton>
