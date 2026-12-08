<script lang="ts" generics="TData extends ST_RowData">
  import { renderSnippet } from '@tanstack/svelte-table';
  import highlightWords from 'highlight-words';
  import {
    type ST_Cell,
    type ST_RefObject,
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterFnName } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  type Chunk = { key: string; match: boolean; text: string };

  const allowedTypes = ['string', 'number'];

  let {
    cell,
    rowRef,
    staticColumnIndex,
    staticRowIndex,
  }: {
    cell: ST_Cell<TData>;
    rowRef?: ST_RefObject<HTMLTableRowElement | null>;
    staticColumnIndex?: number;
    staticRowIndex?: number;
  } = $props();

  const table = $derived(cell.table);
  const column = $derived(cell.column);
  const row = $derived(cell.row);
  const columnDef = $derived(column.columnDef);

  const content = $derived.by((): ST_Renderable => {
    const args = { cell, column, row, staticColumnIndex, staticRowIndex, table };
    let renderedCellValue: ST_Renderable =
      cell.getIsAggregated() && columnDef.AggregatedCell
        ? columnDef.AggregatedCell(args)
        : row.getIsGrouped() && !cell.getIsGrouped()
          ? null
          : cell.getIsGrouped() && columnDef.GroupedCell
            ? columnDef.GroupedCell(args)
            : undefined;

    const isGroupedValue = renderedCellValue !== undefined;

    if (!isGroupedValue) {
      const value = cell.renderValue();
      renderedCellValue =
        value == null ? '' : typeof value === 'number' ? value : String(value);

      const filterValue = column.getFilterValue();
      const globalFilter = table.atoms.globalFilter.get();
      if (
        table.options.enableFilterMatchHighlighting &&
        columnDef.enableFilterMatchHighlighting !== false &&
        String(renderedCellValue) &&
        allowedTypes.includes(typeof value) &&
        ((filterValue &&
          allowedTypes.includes(typeof filterValue) &&
          ['autocomplete', 'text'].includes(columnDef.filterVariant!)) ||
          (globalFilter &&
            allowedTypes.includes(typeof globalFilter) &&
            column.getCanGlobalFilter()))
      ) {
        const text = String(renderedCellValue);
        const chunks = highlightWords({
          matchExactly:
            (filterValue
              ? getColumnFilterFnName(columnDef)
              : table.atoms.globalFilterFn.get()) !== 'fuzzy',
          query: String(filterValue ?? globalFilter ?? ''),
          text,
        });
        if (chunks.length > 1 || chunks[0]?.match) {
          renderedCellValue = renderSnippet(highlighted, { chunks, text });
        }
      }

      if (columnDef.Cell) {
        renderedCellValue = columnDef.Cell({
          cell,
          column,
          renderedCellValue,
          row,
          rowRef,
          staticColumnIndex,
          staticRowIndex,
          table,
        });
      }
    }

    return renderedCellValue;
  });
</script>

{#snippet highlighted({ chunks, text }: { chunks: Chunk[]; text: string })}
  <span aria-label={text} role="note"
    >{#each chunks as chunk (chunk.key)}{#if chunk.match}<mark
          aria-hidden="true"
          class="rounded-xs bg-destructive/20 px-px py-0.5 text-foreground dark:bg-destructive/30"
          data-slot="st-match-highlight">{chunk.text}</mark
        >{:else}<span aria-hidden="true">{chunk.text}</span>{/if}{/each}</span
  >
{/snippet}

<ST_Render value={content} />
