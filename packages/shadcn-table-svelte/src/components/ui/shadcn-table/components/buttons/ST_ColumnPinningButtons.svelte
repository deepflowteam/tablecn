<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type DivProps,
    type ST_Column,
    type ST_ColumnPinningPosition,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';

  let {
    class: className,
    column,
    ...rest
  }: DivProps & { column: ST_Column<TData> } = $props();

  const icons = $derived(column.table.options.icons);
  const localization = $derived(column.table.options.localization);

  const handlePinColumn = (pinDirection: ST_ColumnPinningPosition) => {
    column.pin(pinDirection);
  };
</script>

{#snippet pinButton(
  title: string,
  pinDirection: ST_ColumnPinningPosition,
  iconClass?: string,
)}
  <ST_TooltipButton
    onclick={() => handlePinColumn(pinDirection)}
    size="icon-sm"
    tooltip={title}
    variant="ghost"
  >
    <icons.PushPinIcon class={iconClass} />
  </ST_TooltipButton>
{/snippet}

<div {...rest} class={cn('min-w-17.5 text-center', className)}>
  {#if column.getIsPinned()}
    {@render pinButton(localization.unpin, false)}
  {:else}
    {@render pinButton(localization.pinToLeft, 'start', 'rotate-90')}
    {@render pinButton(localization.pinToRight, 'end', '-rotate-90')}
  {/if}
</div>
