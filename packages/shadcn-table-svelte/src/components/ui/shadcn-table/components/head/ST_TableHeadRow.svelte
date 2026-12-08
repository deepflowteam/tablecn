<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import {
    type ST_HeaderGroup,
    type ST_RowData,
    type ST_TableInstance,
    type TableRowProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_TableHeadCell from '@/components/ui/shadcn-table/components/head/ST_TableHeadCell.svelte';

  let {
    headerGroup,
    table,
    ...rest
  }: TableRowProps & {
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
  {#each headerGroup.headers as header, staticColumnIndex (header.id)}
    <ST_TableHeadCell {header} {staticColumnIndex} />
  {/each}
</tr>
