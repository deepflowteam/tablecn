import { onDestroy, untrack } from 'svelte';
import {
  createVirtualizer,
  type Range,
  type SvelteVirtualizer,
} from '@tanstack/svelte-virtual';
import {
  type ST_ColumnVirtualizer,
  type ST_RowData,
  type ST_TableInstance,
} from '@/components/ui/shadcn-table/types';
import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
import { extraIndexRangeExtractor } from '@/components/ui/shadcn-table/shared/utils/virtualization.utils';

/**
 * The column virtualizer of a table with `enableColumnVirtualization`, which
 * is fixed at mount. Call it during component init. `current` is undefined
 * without virtualization; read in a template or a `$derived`, it follows the
 * scroll, with `virtualColumns`, `virtualPaddingLeft` and `virtualPaddingRight`
 * set on it.
 */
export const useST_ColumnVirtualizer = <TData extends ST_RowData>(
  table: ST_TableInstance<TData>,
  getScrollElement: () => HTMLDivElement | null,
): { readonly current: ST_ColumnVirtualizer | undefined } => {
  if (!table.options.enableColumnVirtualization) return { current: undefined };

  const store = createVirtualizer<HTMLDivElement, HTMLTableCellElement>({
    count: 0,
    estimateSize: () => 0,
    getScrollElement,
    horizontal: true,
    overscan: 3,
    ...parseFromValuesOrFunc(table.options.columnVirtualizerOptions, { table }),
  });

  // The store hands out the same instance on every change, so a counter
  // carries the change. It is bumped untracked: the store emits inside the
  // `setOptions` effect below, which must not depend on it.
  let virtualizer:
    | (ST_ColumnVirtualizer &
        SvelteVirtualizer<HTMLDivElement, HTMLTableCellElement>)
    | undefined;
  let version = $state(0);
  onDestroy(
    store.subscribe((instance) => {
      virtualizer = instance as typeof virtualizer;
      untrack(() => (version += 1));
    }),
  );

  // Pinning and visibility change the pinned indexes, which stay rendered.
  const pinnedIndexes = $derived.by(() => {
    if (!table.options.enableColumnPinning) return { left: [], right: [] };
    const numVisibleColumns = table.getVisibleLeafColumns().length;
    return {
      left: table.getStartVisibleLeafColumns().map((c) => c.getPinnedIndex()),
      right: table
        .getEndVisibleLeafColumns()
        .map((column) => numVisibleColumns - column.getPinnedIndex() - 1)
        .sort((a, b) => a - b),
    };
  });

  // The dragged column stays rendered outside the range, so its `dragend` fires.
  const draggingColumnIndex = $derived.by(() => {
    const draggingColumnId = table.atoms.draggingColumn.get()?.id;
    return draggingColumnId
      ? table
          .getVisibleLeafColumns()
          .findIndex((c) => c.id === draggingColumnId)
      : undefined;
  });

  $effect(() => {
    const scrollElement = getScrollElement();
    const visibleColumns = table.getVisibleLeafColumns();
    const { left, right } = pinnedIndexes;
    const extraIndex = draggingColumnIndex;
    const options = parseFromValuesOrFunc(
      table.options.columnVirtualizerOptions,
      { table },
    );
    if (!scrollElement) return;
    untrack(() =>
      virtualizer?.setOptions({
        count: visibleColumns.length,
        estimateSize: (index: number) => visibleColumns[index]!.getSize(),
        rangeExtractor: (range: Range) => {
          const indexes = extraIndexRangeExtractor(range, extraIndex);
          if (!left.length && !right.length) return indexes;
          return [...new Set([...left, ...indexes, ...right])];
        },
        ...options,
      }),
    );
  });

  const layout = $derived.by(() => {
    void version;
    const virtualColumns = virtualizer?.getVirtualItems() ?? [];
    const numColumns = virtualColumns.length;
    if (!virtualizer || !numColumns) {
      return { virtualColumns, virtualPaddingLeft: 0, virtualPaddingRight: 0 };
    }
    const numPinnedLeft = pinnedIndexes.left.length;
    const numPinnedRight = pinnedIndexes.right.length;
    const totalSize = virtualizer.getTotalSize();
    const leftNonPinnedStart = virtualColumns[numPinnedLeft]?.start || 0;
    const leftNonPinnedEnd = virtualColumns[numPinnedLeft - 1]?.end || 0;
    const rightNonPinnedStart =
      virtualColumns[numColumns - numPinnedRight]?.start || 0;
    const rightNonPinnedEnd =
      virtualColumns[numColumns - numPinnedRight - 1]?.end || 0;
    return {
      virtualColumns,
      virtualPaddingLeft: leftNonPinnedStart - leftNonPinnedEnd,
      virtualPaddingRight:
        totalSize -
        rightNonPinnedEnd -
        (numPinnedRight ? totalSize - rightNonPinnedStart : 0),
    };
  });

  $effect(() => {
    const { columnVirtualizerInstanceRef } = table.options;
    if (columnVirtualizerInstanceRef && virtualizer) {
      columnVirtualizerInstanceRef.current = Object.assign(virtualizer, layout);
    }
  });

  return {
    get current() {
      return virtualizer && Object.assign(virtualizer, layout);
    },
  };
};
