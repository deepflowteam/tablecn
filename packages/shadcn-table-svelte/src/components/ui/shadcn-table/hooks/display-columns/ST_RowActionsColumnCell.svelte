<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ST_Cell,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_ToggleRowActionMenuButton from '@/components/ui/shadcn-table/components/buttons/ST_ToggleRowActionMenuButton.svelte';

  let {
    cell,
    row,
    staticRowIndex,
  }: {
    cell: ST_Cell<TData>;
    row: ST_Row<TData>;
    staticRowIndex?: number;
  } = $props();
</script>

{#if row.table.options.renderRowActions}
  <div class="flex items-center justify-center gap-1">
    <ST_ToggleRowActionMenuButton {cell} {row} {staticRowIndex} />
  </div>
{:else}
  <ST_ToggleRowActionMenuButton {cell} {row} {staticRowIndex} />
{/if}
