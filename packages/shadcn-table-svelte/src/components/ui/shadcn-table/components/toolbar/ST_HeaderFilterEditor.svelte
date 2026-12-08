<script lang="ts" module>
  import {
    type ST_Column,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterFnName } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { getFilterFocusTarget } from '@/components/ui/shadcn-table/shared/utils/utils';

  /**
   * The chips mode value editor's width: 260 px, or 308 px for a date, datetime
   * or time range, whose one range box keeps the 288 px minimum of the two
   * boxes it replaced, so it fits beside the 10 px padding.
   */
  export const filterEditorClassName = <TData extends ST_RowData>(
    column: ST_Column<TData>,
  ) => {
    const { columnDef } = column;
    const { filterVariant } = columnDef;
    const isDateLike = !!(
      filterVariant?.startsWith('date') || filterVariant?.startsWith('time')
    );
    const isRange =
      !!filterVariant?.includes('range') ||
      ['between', 'betweenInclusive', 'inNumberRange'].includes(
        getColumnFilterFnName(columnDef),
      );
    return isDateLike && isRange ? 'w-77 max-w-[calc(100vw-1rem)]' : 'w-65';
  };

  /** Focuses what the column's filter takes focus on; false when it is not mounted. */
  export const focusFilterInput = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
    columnId: string,
  ) => {
    const target = getFilterFocusTarget(table, columnId);
    if (!target) return false;
    target.focus();
    return true;
  };

  /** Closes the open chips mode editor, wherever it was opened. */
  export const closeFilterEditor = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
  ) =>
    table.setFilterChips((old) => ({
      ...old,
      openAnchor: null,
      openColumnId: null,
    }));
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import * as Popover from '@/components/ui/popover';
  import { ST_COLUMN_ACTIONS_ATTR } from '@/components/ui/shadcn-table/shared/utils/drag.utils';
  import ST_FilterEditor from '@/components/ui/shadcn-table/components/toolbar/ST_FilterEditor.svelte';

  /**
   * The chips mode value editor the column menu opens, anchored to the column's
   * header cell; closing it returns focus to the header's menu button. The
   * table layout mounts it beside the top toolbar, so it works with a custom
   * `renderTopToolbar` too.
   */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  // A mode change to or from a between mode changes the editor's width.
  const column = $derived.by(() => {
    const { openAnchor, openColumnId } = table.atoms.filterChips.get();
    table.atoms.columnFilterFns.get();
    return table.options.columnFilterDisplayMode === 'chips' &&
      openAnchor === 'header' &&
      openColumnId
      ? table.getAllLeafColumns().find((leaf) => leaf.id === openColumnId)
      : undefined;
  });
  const cell = $derived(
    column ? (table.refs.tableHeadCellRefs.current?.[column.id] ?? null) : null,
  );
</script>

<Popover.Root
  bind:open={
    () => !!column && !!cell,
    (next) => {
      if (!next) closeFilterEditor(table);
    }
  }
>
  {#if column}
    <!-- The closing column menu hands focus back to the header first. -->
    <Popover.Content
      align="start"
      class={filterEditorClassName(column)}
      customAnchor={cell}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        cell?.querySelector<HTMLElement>(`[${ST_COLUMN_ACTIONS_ATTR}]`)?.focus();
      }}
      onFocusOutside={(event) => event.preventDefault()}
      onOpenAutoFocus={(event) => {
        if (focusFilterInput(table, column.id)) event.preventDefault();
      }}
      sideOffset={8}
    >
      <ST_FilterEditor
        {column}
        onRemoved={() => closeFilterEditor(table)}
        {table}
      />
    </Popover.Content>
  {/if}
</Popover.Root>
