<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ST_Cell,
    type ST_Renderable,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_ExpandButton from '@/components/ui/shadcn-table/components/buttons/ST_ExpandButton.svelte';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    cell,
    row,
    staticRowIndex,
  }: {
    cell: ST_Cell<TData>;
    row: ST_Row<TData>;
    staticRowIndex?: number;
  } = $props();

  const table = $derived(row.table);
  const column = $derived(cell.column);
  const subRowsLength = $derived(row.subRows?.length);
</script>

{#if table.options.groupedColumnMode === 'remove' && row.groupingColumnId}
  <div class="flex flex-row items-center gap-1">
    <ST_ExpandButton {row} {staticRowIndex} />
    <ST_Tooltip
      side="right"
      title={String(table.getColumn(row.groupingColumnId)?.columnDef.header)}
    >
      {#snippet children(tooltipProps)}
        <span {...tooltipProps}>
          <ST_Render value={row.groupingValue as ST_Renderable} />
        </span>
      {/snippet}
    </ST_Tooltip>
    {#if subRowsLength}
      <span>({subRowsLength})</span>
    {/if}
  </div>
{:else}
  <ST_ExpandButton {row} {staticRowIndex} />
  <ST_Render
    value={column.columnDef.GroupedCell?.({ cell, column, row, table })}
  />
{/if}
