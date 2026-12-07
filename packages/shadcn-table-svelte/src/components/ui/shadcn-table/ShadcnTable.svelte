<script lang="ts" generics="TData extends ST_RowData">
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import ST_GlobalFilterTextField from '@/components/ui/shadcn-table/components/inputs/ST_GlobalFilterTextField.svelte';
  import ST_Table from '@/components/ui/shadcn-table/components/table/ST_Table.svelte';
  import ST_TablePagination from '@/components/ui/shadcn-table/components/toolbar/ST_TablePagination.svelte';
  import { setSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  // The table instance is fixed for the component's life.
  // svelte-ignore state_referenced_locally
  setSTContext(table);

  const options = $derived(table.options);
</script>

<div
  {@attach attachRef(table.refs.tableLayoutRef)}
  class="flex w-full flex-col overflow-hidden rounded-md border bg-background"
  data-slot="st-table-layout"
>
  {#if options.enableTopToolbar && options.enableGlobalFilter}
    <div
      {@attach attachRef(table.refs.topToolbarRef)}
      class="flex items-center justify-end gap-2 border-b p-2"
    >
      <ST_GlobalFilterTextField {table} />
    </div>
  {/if}
  <ST_Table {table} />
  {#if options.enableBottomToolbar && options.enablePagination}
    <div {@attach attachRef(table.refs.bottomToolbarRef)} class="border-t">
      <ST_TablePagination {table} />
    </div>
  {/if}
</div>
