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
  import { hasFooterContent } from '@/components/ui/shadcn-table/components/footer/ST_TableFooter.svelte';
  import ST_TableFooterCell from '@/components/ui/shadcn-table/components/footer/ST_TableFooterCell.svelte';

  let {
    columnVirtualizer,
    footerGroup,
    table,
    ...rest
  }: TableRowProps & {
    columnVirtualizer?: ST_ColumnVirtualizer;
    footerGroup: ST_HeaderGroup<TData>;
    table: ST_TableInstance<TData>;
  } = $props();

  const tableRowProps = $derived({
    ...parseFromValuesOrFunc(table.options.stTableFooterRowProps, {
      footerGroup,
      table,
    }),
    ...rest,
  });

  const virtualColumns = $derived(columnVirtualizer?.virtualColumns);
  const virtualPaddingLeft = $derived(columnVirtualizer?.virtualPaddingLeft);
  const virtualPaddingRight = $derived(columnVirtualizer?.virtualPaddingRight);
  const footers = $derived(
    virtualColumns
      ? virtualColumns.flatMap(({ index }) =>
          footerGroup.headers[index]
            ? [{ footer: footerGroup.headers[index], staticColumnIndex: index }]
            : [],
        )
      : footerGroup.headers.map((footer, staticColumnIndex) => ({
          footer,
          staticColumnIndex,
        })),
  );
</script>

{#if hasFooterContent(footerGroup)}
  <tr
    {...tableRowProps}
    class={cn(
      'relative w-full bg-background',
      table.options.layoutMode?.startsWith('grid') && 'flex',
      tableRowProps.class,
    )}
  >
    {#if virtualPaddingLeft}
      <th style="display: flex; width: {virtualPaddingLeft}px"></th>
    {/if}
    {#each footers as { footer, staticColumnIndex } (footer.id)}
      <ST_TableFooterCell {footer} {staticColumnIndex} />
    {/each}
    {#if virtualPaddingRight}
      <th style="display: flex; width: {virtualPaddingRight}px"></th>
    {/if}
  </tr>
{/if}
