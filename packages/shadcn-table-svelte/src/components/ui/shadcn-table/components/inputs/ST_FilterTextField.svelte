<script lang="ts" generics="TData extends ST_RowData">
  import { Input } from '@/components/ui/input';
  import {
    type ST_CoreTableInstance,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnLabel } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';

  let {
    header,
    table,
  }: { header: ST_Header<TData>; table: ST_CoreTableInstance<TData> } =
    $props();

  // The field holds its own text and seeds it once; the table state follows it.
  // svelte-ignore state_referenced_locally
  let value = $state(String(header.column.getFilterValue() ?? ''));
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const placeholder = $derived(
    table.options.localization.filterByColumn?.replace(
      '{column}',
      getColumnLabel(header.column),
    ),
  );

  const oninput = () => {
    clearTimeout(timeout);
    timeout = setTimeout(
      () => header.column.setFilterValue(value || undefined),
      table.options.columnFilterDebounceMs,
    );
  };

  $effect(() => () => clearTimeout(timeout));
</script>

<Input
  bind:value
  aria-label={placeholder}
  class="h-7 text-xs font-normal"
  {oninput}
  onclick={(event: MouseEvent) => event.stopPropagation()}
  {placeholder}
/>
