<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_RowPinButton from '@/components/ui/shadcn-table/components/buttons/ST_RowPinButton.svelte';

  let { row, ...rest }: ButtonProps & { row: ST_Row<TData> } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);
  const canPin = $derived(parseFromValuesOrFunc(options.enableRowPinning, row));
</script>

{#if canPin}
  {#if options.rowPinningDisplayMode === 'top-and-bottom' && !row.getIsPinned()}
    <div
      class={cn(
        'flex',
        table.atoms.density.get() === 'compact' ? 'flex-row' : 'flex-col',
      )}
    >
      <ST_RowPinButton pinningPosition="top" {row} {...rest} />
      <ST_RowPinButton pinningPosition="bottom" {row} {...rest} />
    </div>
  {:else}
    <ST_RowPinButton
      pinningPosition={options.rowPinningDisplayMode === 'bottom'
        ? 'bottom'
        : 'top'}
      {row}
      {...rest}
    />
  {/if}
{/if}
