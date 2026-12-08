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
  const isFullScreen = $derived(table.atoms.isFullScreen.get());

  // The button moves when the layout fills the screen, so its tooltip closes
  // with the click instead of staying where the button was.
  let tooltipOpened = $state(false);

  const handleToggleFullScreen = () => {
    tooltipOpened = false;
    table.setIsFullScreen(!isFullScreen);
  };
</script>

<ST_TooltipButton
  bind:open={tooltipOpened}
  aria-label={localization.toggleFullScreen}
  onclick={handleToggleFullScreen}
  size="icon"
  tooltip={rest.title ?? localization.toggleFullScreen}
  variant="ghost"
  {...rest}
  title={undefined}
>
  {#if isFullScreen}
    <icons.FullscreenExitIcon />
  {:else}
    <icons.FullscreenIcon />
  {/if}
</ST_TooltipButton>
