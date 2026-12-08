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
  const showGlobalFilter = $derived(table.atoms.showGlobalFilter.get());

  // Closed, a click opens the field, which focuses itself; open, one click
  // clears the search and closes the field.
  const handleToggleSearch = () => {
    if (showGlobalFilter) {
      table.setGlobalFilter(undefined);
      table.setShowGlobalFilter(false);
    } else {
      table.setShowGlobalFilter(true);
    }
  };
</script>

<ST_TooltipButton
  aria-label={rest.title ?? localization.showHideSearch}
  onclick={handleToggleSearch}
  size="icon"
  tooltip={rest.title ?? localization.showHideSearch}
  variant="ghost"
  {...rest}
  title={undefined}
>
  {#if showGlobalFilter}
    <icons.SearchOffIcon />
  {:else}
    <icons.SearchIcon />
  {/if}
</ST_TooltipButton>
