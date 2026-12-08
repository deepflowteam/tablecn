<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ST_CoreTableInstance,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  let {
    row,
    staticRowIndex,
    table,
  }: {
    row: ST_Row<TData>;
    staticRowIndex?: number;
    table: ST_CoreTableInstance<TData>;
  } = $props();

  const pagination = $derived(table.atoms.pagination.get());
</script>

<span class="text-muted-foreground tabular-nums">
  {((table.options.rowNumberDisplayMode === 'static'
    ? (staticRowIndex || 0) +
      (pagination.pageSize || 0) * (pagination.pageIndex || 0)
    : row.index) ?? 0) + 1}
</span>
