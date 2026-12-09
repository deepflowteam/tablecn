<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import * as RadioGroup from '@/components/ui/radio-group';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import { useST_ColumnVirtualizer } from '@/components/ui/shadcn-table/hooks/useST_ColumnVirtualizer.svelte';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_TableBody from '@/components/ui/shadcn-table/components/body/ST_TableBody.svelte';
  import ST_TableFooter from '@/components/ui/shadcn-table/components/footer/ST_TableFooter.svelte';
  import ST_TableHead from '@/components/ui/shadcn-table/components/head/ST_TableHead.svelte';
  import {
    type ST_RowData,
    type ST_TableInstance,
    type TableProps,
  } from '@/components/ui/shadcn-table/types';
  import {
    parseCSSVarId,
    styleToString,
  } from '@/components/ui/shadcn-table/shared/utils/style.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    scrollElement,
    table,
    ...rest
  }: TableProps & {
    /** The scroll box, for the row and column virtualizers. */
    scrollElement: HTMLDivElement | null;
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const tableProps = $derived({
    ...parseFromValuesOrFunc(options.stTableProps, { table }),
    ...rest,
  });
  const caption = $derived(
    parseFromValuesOrFunc(options.renderCaption, { table }),
  );
  const columnSizeVars = $derived.by(() => {
    const sizes: Record<string, number | string | undefined> = {};
    for (const header of table.getFlatHeaders()) {
      const size = header.getSize();
      sizes[`--header-${parseCSSVarId(header.id)}-size`] = size;
      sizes[`--col-${parseCSSVarId(header.column.id)}-size`] = size;
    }
    // Grid columns grow into spare width; past the frame they keep their set
    // widths and the box scrolls sideways.
    sizes.minWidth =
      options.layoutMode === 'grid' ? `${table.getTotalSize()}px` : undefined;
    return sizes;
  });

  // The table instance is fixed for the component's life.
  // svelte-ignore state_referenced_locally
  const columnVirtualizer = useST_ColumnVirtualizer(table, () => scrollElement);

  const selectedRowId = $derived.by(() => {
    const rowSelection = table.atoms.rowSelection.get();
    return Object.keys(rowSelection).find((id) => rowSelection[id]) ?? '';
  });
</script>

{#snippet tableElement()}
<table
  {...tableProps}
  {@attach attachRef(table.refs.tableRef)}
  class={cn(
    'relative w-full caption-bottom border-separate border-spacing-0',
    options.layoutMode?.startsWith('grid') && 'grid',
    tableProps.class,
  )}
  style={[styleToString(columnSizeVars), tableProps.style]
    .filter(Boolean)
    .join('; ')}
>
  {#if caption != null && caption !== false}
    <caption><ST_Render value={caption} /></caption>
  {/if}
  {#if options.enableTableHead}
    <ST_TableHead columnVirtualizer={columnVirtualizer.current} {table} />
  {/if}
  <ST_TableBody
    columnVirtualizer={columnVirtualizer.current}
    {scrollElement}
    {table}
  />
  {#if options.enableTableFooter}
    <ST_TableFooter columnVirtualizer={columnVirtualizer.current} {table} />
  {/if}
</table>
{/snippet}

<!-- Single-row selection: one radio group for every row radio, so arrow keys
     move between rows and the radios count as "n of m". `block` resets the
     part's grid. -->
{#if options.enableRowSelection && options.enableMultiRowSelection === false}
  <RadioGroup.Root
    aria-label={options.localization.toggleSelectRow}
    bind:value={
      () => selectedRowId, (id) => table.getRow(id).toggleSelected(true)
    }
    class="block"
  >
    {@render tableElement()}
  </RadioGroup.Root>
{:else}
  {@render tableElement()}
{/if}
