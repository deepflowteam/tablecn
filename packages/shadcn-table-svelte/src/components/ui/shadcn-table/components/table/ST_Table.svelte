<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import ST_TableBody from '@/components/ui/shadcn-table/components/body/ST_TableBody.svelte';
  import ST_TableHeadCell from '@/components/ui/shadcn-table/components/head/ST_TableHeadCell.svelte';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import {
    parseCSSVarId,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  const isGrid = $derived(!!table.options.layoutMode?.startsWith('grid'));
  const columnSizeVars = $derived.by(() => {
    const sizes: Record<string, number> = {};
    for (const header of table.getFlatHeaders()) {
      const size = header.getSize();
      sizes[`--header-${parseCSSVarId(header.id)}-size`] = size;
      sizes[`--col-${parseCSSVarId(header.column.id)}-size`] = size;
    }
    return sizes;
  });
  const isVirtual = $derived(!!table.options.enableRowVirtualization);

  // State, not only the ref: the body's virtualizer waits for this element,
  // and a child's effects run before the parent's `bind:this` lands.
  let containerElement = $state<HTMLDivElement | null>(null);
  $effect(() => {
    table.refs.tableContainerRef.current = containerElement;
  });
</script>

<div
  bind:this={containerElement}
  class={cn('relative w-full overflow-auto', isVirtual && 'max-h-[600px]')}
  data-slot="st-table-container"
>
  <table
    {@attach attachRef(table.refs.tableRef)}
    class={cn('w-full caption-bottom border-separate border-spacing-0', isGrid && 'grid')}
    style={styleToString(columnSizeVars)}
  >
    <thead
      {@attach attachRef(table.refs.tableHeadRef)}
      class={cn(
        isGrid && 'grid',
        (isVirtual || table.options.enableStickyHeader) &&
          'sticky top-0 z-3 bg-background',
      )}
    >
      {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
        <tr class={cn('w-full border-b', isGrid && 'flex')}>
          {#each headerGroup.headers as header (header.id)}
            <ST_TableHeadCell {header} {table} />
          {/each}
        </tr>
      {/each}
    </thead>
    <ST_TableBody scrollElement={containerElement} {table} />
  </table>
</div>
