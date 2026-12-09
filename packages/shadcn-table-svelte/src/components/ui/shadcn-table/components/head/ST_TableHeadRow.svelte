<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type ST_ColumnVirtualizer,
    type ST_HeaderGroup,
    type ST_RowData,
    type ST_TableInstance,
    type TableRowProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_TableHeadCell from '@/components/ui/shadcn-table/components/head/ST_TableHeadCell.svelte';

  let {
    columnVirtualizer,
    headerGroup,
    table,
    ...rest
  }: TableRowProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    headerGroup: ST_HeaderGroup<TData>;
    table: ST_TableInstance<TData>;
  } = $props();

  const layoutMode = $derived(table.options.layoutMode);
  const stickyHeader = $derived(
    table.atoms.isFullScreen.get() ||
      table.atoms.viewSettings.get().stickyHeader,
  );
  const tableRowProps = $derived({
    ...parseFromValuesOrFunc(table.options.stTableHeadRowProps, {
      headerGroup,
      table,
    }),
    ...rest,
  });

  const virtualColumns = $derived(columnVirtualizer?.virtualColumns);
  const virtualPaddingLeft = $derived(columnVirtualizer?.virtualPaddingLeft);
  const virtualPaddingRight = $derived(columnVirtualizer?.virtualPaddingRight);
  const headers = $derived(
    virtualColumns
      ? virtualColumns.flatMap(({ index }) =>
          headerGroup.headers[index]
            ? [{ header: headerGroup.headers[index], staticColumnIndex: index }]
            : [],
        )
      : headerGroup.headers.map((header, staticColumnIndex) => ({
          header,
          staticColumnIndex,
        })),
  );
</script>

<tr
  {...tableRowProps}
  class={cn(
    'top-0 bg-background',
    layoutMode?.startsWith('grid') && 'flex',
    stickyHeader && layoutMode === 'semantic' ? 'sticky' : 'relative',
    tableRowProps.class,
  )}
>
  {#if virtualPaddingLeft}
    <th style="display: flex; width: {virtualPaddingLeft}px"></th>
  {/if}
  {#each headers as { header, staticColumnIndex } (header.id)}
    <ST_TableHeadCell
      {header}
      measureElement={columnVirtualizer?.measureElement}
      {staticColumnIndex}
    />
  {/each}
  {#if virtualPaddingRight}
    <th style="display: flex; width: {virtualPaddingRight}px"></th>
  {/if}
</tr>
