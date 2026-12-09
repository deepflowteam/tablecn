<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type ST_ColumnVirtualizer,
    type ST_RowData,
    type ST_TableInstance,
    type TableHeadProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_TableHeadRow from '@/components/ui/shadcn-table/components/head/ST_TableHeadRow.svelte';
  import ST_ToolbarAlertBanner from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarAlertBanner.svelte';
  import { useST_ColumnFlip } from '@/components/ui/shadcn-table/hooks/useST_ColumnFlip.svelte';
  import { useST_DragAutoScroll } from '@/components/ui/shadcn-table/hooks/useST_DragAutoScroll.svelte';

  let {
    columnVirtualizer,
    table,
    ...rest
  }: TableHeadProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    table: ST_TableInstance<TData>;
  } = $props();

  // The table instance is fixed for the component's life.
  // svelte-ignore state_referenced_locally
  useST_ColumnFlip(table);
  // svelte-ignore state_referenced_locally
  useST_DragAutoScroll(table);

  const isGrid = $derived(!!table.options.layoutMode?.startsWith('grid'));
  const tableHeadProps = $derived({
    ...parseFromValuesOrFunc(table.options.stTableHeadProps, { table }),
    ...rest,
  });
  // The option only seeds the setting; the switch decides.
  const stickyHeader = $derived(
    table.atoms.isFullScreen.get() ||
      table.atoms.viewSettings.get().stickyHeader,
  );
  const showHeadOverlay = $derived(
    table.options.positionToolbarAlertBanner === 'head-overlay' &&
      (table.atoms.showAlertBanner.get() ||
        table.getSelectedRowModel().rows.length > 0),
  );
</script>

<thead
  {...tableHeadProps}
  {@attach attachRef(table.refs.tableHeadRef)}
  class={cn(
    isGrid && 'grid',
    stickyHeader ? 'sticky z-2' : 'relative',
    isGrid && stickyHeader && 'top-0',
    tableHeadProps.class,
  )}
>
  {#if showHeadOverlay}
    <tr class={cn(isGrid && 'grid')}>
      <th
        class={cn('p-0', isGrid && 'grid')}
        colspan={table.getVisibleLeafColumns().length}
      >
        <ST_ToolbarAlertBanner {table} />
      </th>
    </tr>
  {:else}
    {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
      <ST_TableHeadRow {columnVirtualizer} {headerGroup} {table} />
    {/each}
  {/if}
</thead>
