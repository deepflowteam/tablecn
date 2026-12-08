<script lang="ts" generics="TData extends ST_RowData">
  import { type RowPinningPosition } from '@tanstack/svelte-table';
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import {
    type ButtonProps,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    pinningPosition,
    row,
    ...rest
  }: ButtonProps & {
    pinningPosition: RowPinningPosition;
    row: ST_Row<TData>;
  } = $props();

  const options = $derived(row.table.options);
  const isPinned = $derived(row.getIsPinned());

  let tooltipOpened = $state(false);

  const handleTogglePin = (event: MouseEvent) => {
    tooltipOpened = false;
    event.stopPropagation();
    row.pin(row.getIsPinned() ? false : pinningPosition);
  };
</script>

<!-- The button's own focus and hover open the tooltip, with no delay. -->
<ST_Tooltip
  bind:open={() => tooltipOpened, () => {}}
  title={isPinned ? options.localization.unpin : options.localization.pin}
>
  {#snippet children(tooltipProps)}
    <Button
      {...mergeProps(tooltipProps, {
        'aria-label': options.localization.pin,
        onblur: () => (tooltipOpened = false),
        onclick: handleTogglePin,
        onfocus: () => (tooltipOpened = true),
        onmouseenter: () => (tooltipOpened = true),
        onmouseleave: () => (tooltipOpened = false),
        size: 'icon-sm',
        type: 'button',
        variant: 'ghost',
      }, rest) as ButtonProps}
    >
      {#if isPinned}
        <options.icons.CloseIcon />
      {:else}
        <options.icons.PushPinIcon
          class={options.rowPinningDisplayMode === 'sticky'
            ? 'rotate-135'
            : pinningPosition === 'top'
              ? 'rotate-180'
              : ''}
        />
      {/if}
    </Button>
  {/snippet}
</ST_Tooltip>
