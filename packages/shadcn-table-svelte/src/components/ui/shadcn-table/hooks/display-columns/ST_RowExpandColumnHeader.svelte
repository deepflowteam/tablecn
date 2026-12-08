<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_ExpandAllButton from '@/components/ui/shadcn-table/components/buttons/ST_ExpandAllButton.svelte';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';

  /**
   * Under `groupedColumnMode: 'remove'` the header is a breadcrumb of the
   * grouped columns: per column its icon and name, chevrons between them.
   */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const groupedColumns = $derived(
    options.groupedColumnMode === 'remove'
      ? table.atoms.grouping
          .get()
          .flatMap((columnId) => table.getColumn(columnId) ?? [])
      : [],
  );
</script>

<span class="inline-flex items-center gap-1 whitespace-nowrap">
  {#if options.enableExpandAll}
    <ST_ExpandAllButton {table} />
  {/if}
  {#each groupedColumns as column, index (column.id)}
    {#if index > 0}
      <options.icons.ChevronRightIcon
        aria-hidden
        class="size-3.5 shrink-0 opacity-70 rtl:rotate-180"
      />
    {/if}
    <ST_ColumnIcon {column} />
    <span>{column.columnDef.header}</span>
  {/each}
</span>
