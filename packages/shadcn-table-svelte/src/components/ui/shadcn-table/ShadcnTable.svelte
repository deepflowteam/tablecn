<script lang="ts" generics="TData extends ST_RowData">
  import ST_TableLayout from '@/components/ui/shadcn-table/components/table/ST_TableLayout.svelte';
  import { setSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  // The table instance is fixed for the component's life.
  // svelte-ignore state_referenced_locally
  setSTContext(table);
</script>

<ST_TableLayout {table} />
