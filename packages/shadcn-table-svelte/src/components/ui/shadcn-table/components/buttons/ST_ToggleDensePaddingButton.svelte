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
  const density = $derived(table.atoms.density.get());

  const handleToggleDensePadding = () => {
    table.setDensity(
      density === 'comfortable'
        ? 'compact'
        : density === 'compact'
          ? 'spacious'
          : 'comfortable',
    );
  };
</script>

<ST_TooltipButton
  aria-label={localization.toggleDensity}
  onclick={handleToggleDensePadding}
  size="icon"
  tooltip={rest.title ?? localization.toggleDensity}
  variant="ghost"
  {...rest}
  title={undefined}
>
  {#if density === 'compact'}
    <icons.DensitySmallIcon />
  {:else if density === 'comfortable'}
    <icons.DensityMediumIcon />
  {:else}
    <icons.DensityLargeIcon />
  {/if}
</ST_TooltipButton>
