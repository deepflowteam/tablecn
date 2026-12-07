<script lang="ts" generics="TData extends ST_RowData">
  import { Input } from '@/components/ui/input';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  // The field holds its own text and seeds it once; the table state follows it.
  // svelte-ignore state_referenced_locally
  let value = $state(String(table.atoms.globalFilter.get() ?? ''));
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const oninput = () => {
    clearTimeout(timeout);
    timeout = setTimeout(
      () => table.setGlobalFilter(value || undefined),
      table.options.globalFilterDebounceMs,
    );
  };

  $effect(() => () => clearTimeout(timeout));
</script>

<Input
  {@attach attachRef(table.refs.searchInputRef)}
  bind:value
  aria-label={table.options.localization.search}
  class="h-8 w-56"
  {oninput}
  placeholder={table.options.localization.search}
/>
