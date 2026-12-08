<script lang="ts" generics="TData extends ST_RowData">
  import { type VirtualItem } from '@tanstack/svelte-virtual';
  import * as Collapsible from '@/components/ui/collapsible';
  import { cn } from '@/lib/utils';
  import {
    type ST_Row,
    type ST_RowData,
    type TableCellProps,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  let {
    measureElement,
    row,
    staticRowIndex,
    virtualRow,
    ...rest
  }: TableCellProps & {
    measureElement?: (node: HTMLTableRowElement | null | undefined) => void;
    row: ST_Row<TData>;
    staticRowIndex: number;
    /** The virtual item of the row the panel belongs to. */
    virtualRow?: VirtualItem;
  } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);
  const isGrid = $derived(!!options.layoutMode?.startsWith('grid'));

  // `hover` is ST_TableBodyRow's flag, not a <tr> attribute.
  const tableRowProps = $derived.by(() => {
    const { hover: _hover, ...props } = {
      ...parseFromValuesOrFunc(options.stTableBodyRowProps, {
        isDetailPanel: true,
        row,
        staticRowIndex,
        table,
      }),
    };
    return props;
  });

  const tableCellProps = $derived({
    ...parseFromValuesOrFunc(options.stDetailPanelProps, { row, table }),
    ...rest,
  } as TableCellProps);

  const isExpanded = $derived(row.getIsExpanded());
  const detailPanel = $derived(
    table.atoms.isLoading.get()
      ? null
      : options.renderDetailPanel?.({ row, table }),
  );

  const measure = (node: HTMLTableRowElement) => {
    measureElement?.(node);
  };
</script>

<!-- A virtual panel sits right below its row: the row's offset plus its measured height. -->
<tr
  data-index={options.renderDetailPanel ? staticRowIndex * 2 + 1 : staticRowIndex}
  {...tableRowProps}
  {@attach measure}
  class={cn('w-full', isGrid && 'flex', tableRowProps.class)}
  style={[
    virtualRow &&
      `position: absolute; top: ${virtualRow.size}px; transform: translateY(${virtualRow.start}px)`,
    tableRowProps.style,
  ]
    .filter(Boolean)
    .join('; ') || undefined}
>
  <td
    colspan={table.getVisibleLeafColumns().length}
    {...tableCellProps}
    class={cn(
      'w-full border-b px-4 text-sm',
      isGrid && 'flex',
      !isExpanded && 'border-b-0',
      detailPanel && isExpanded ? 'py-4' : 'py-0',
      virtualRow ? 'bg-background' : 'transition-all duration-150 ease-in-out',
      tableCellProps.align === 'center'
        ? 'text-center'
        : tableCellProps.align === 'right'
          ? 'flex-row-reverse text-end'
          : tableCellProps.align === 'justify'
            ? 'text-justify'
            : 'text-start',
      tableCellProps.class,
    )}
  >
    {#if virtualRow}
      {#if isExpanded}
        <ST_Render value={detailPanel} />
      {/if}
    {:else}
      <!-- A grid cell is flex: the panel fills it, so a chart measures its width. -->
      <Collapsible.Root class={cn(isGrid && 'w-full min-w-0')} open={isExpanded}>
        <Collapsible.Content
          class="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
        >
          {#snippet child({ props })}
            <!-- The part keeps a closed panel mounted and hidden; a closed
                 panel renders nothing. -->
            <div {...props}>
              {#if !props.hidden}
                <ST_Render value={detailPanel} />
              {/if}
            </div>
          {/snippet}
        </Collapsible.Content>
      </Collapsible.Root>
    {/if}
  </td>
</tr>
