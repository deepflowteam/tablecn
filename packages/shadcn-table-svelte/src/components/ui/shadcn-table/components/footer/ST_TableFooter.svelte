<script lang="ts" module>
  import {
    type ST_HeaderGroup,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  /** Whether any column of the group defines a footer. */
  export const hasFooterContent = <TData extends ST_RowData>(
    footerGroup: ST_HeaderGroup<TData>,
  ) =>
    !!footerGroup.headers?.some(
      (header) =>
        (typeof header.column.columnDef.footer === 'string' &&
          !!header.column.columnDef.footer) ||
        header.column.columnDef.Footer,
    );
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type ST_ColumnVirtualizer,
    type ST_TableInstance,
    type TableFooterProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_TableFooterRow from '@/components/ui/shadcn-table/components/footer/ST_TableFooterRow.svelte';

  let {
    columnVirtualizer,
    table,
    ...rest
  }: TableFooterProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const tableFooterProps = $derived({
    ...parseFromValuesOrFunc(options.stTableFooterProps, { table }),
    ...rest,
  });
  const stickFooter = $derived(
    (table.atoms.isFullScreen.get() || options.enableStickyFooter) &&
      options.enableStickyFooter !== false,
  );
  const footerGroups = $derived(table.getFooterGroups());
</script>

{#if footerGroups.some(hasFooterContent)}
  <tfoot
    {...tableFooterProps}
    {@attach attachRef(table.refs.tableFooterRef)}
    class={cn(
      options.layoutMode?.startsWith('grid') && 'grid',
      stickFooter
        ? 'sticky bottom-0 z-1 opacity-[0.97] outline outline-1 outline-border'
        : 'relative',
      tableFooterProps.class,
    )}
  >
    {#each footerGroups as footerGroup (footerGroup.id)}
      <ST_TableFooterRow {columnVirtualizer} {footerGroup} {table} />
    {/each}
  </tfoot>
{/if}
