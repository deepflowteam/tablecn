<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type ST_HeaderGroup,
    type ST_RowData,
    type ST_TableInstance,
    type TableRowProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import { hasFooterContent } from '@/components/ui/shadcn-table/components/footer/ST_TableFooter.svelte';
  import ST_TableFooterCell from '@/components/ui/shadcn-table/components/footer/ST_TableFooterCell.svelte';

  let {
    footerGroup,
    table,
    ...rest
  }: TableRowProps & {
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
    {#each footerGroup.headers as footer, staticColumnIndex (footer.id)}
      <ST_TableFooterCell {footer} {staticColumnIndex} />
    {/each}
  </tr>
{/if}
