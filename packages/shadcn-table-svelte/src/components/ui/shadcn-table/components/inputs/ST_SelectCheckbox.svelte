<script lang="ts" generics="TData extends ST_RowData">
  import { Checkbox } from '@/components/ui/checkbox';
  import {
    type ST_CoreTableInstance,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import {
    getIsRowSelected,
    getST_RowSelectionHandler,
    getST_SelectAllHandler,
  } from '@/components/ui/shadcn-table/shared/utils/row.utils';

  let {
    row,
    staticRowIndex,
    table,
  }: {
    row?: ST_Row<TData>;
    staticRowIndex?: number;
    table: ST_CoreTableInstance<TData>;
  } = $props();

  const isSelectAll = $derived(!row);
  const allMode = $derived(table.options.selectAllMode === 'all');
  const checked = $derived(
    row
      ? getIsRowSelected({ row, table })
      : allMode
        ? table.getIsAllRowsSelected()
        : table.getIsAllPageRowsSelected(),
  );
  const indeterminate = $derived(
    !checked &&
      (row
        ? row.getIsSomeSelected() && row.getCanSelectSubRows()
        : allMode
          ? table.getIsSomeRowsSelected()
          : table.getIsSomePageRowsSelected()),
  );
  const label = $derived(
    isSelectAll
      ? table.options.localization.toggleSelectAll
      : table.options.localization.toggleSelectRow,
  );

  const onclick = (event: MouseEvent) => {
    event.stopPropagation();
    if (row) {
      getST_RowSelectionHandler({ row, staticRowIndex, table })(event, !checked);
    } else {
      getST_SelectAllHandler({ table })(event, !checked);
    }
  };
</script>

<!-- The click handler selects, with its event for Shift ranges; the part's own
     toggle writes nowhere, so the box always shows the table's state. -->
<Checkbox
  aria-label={label}
  bind:checked={() => checked, () => {}}
  disabled={row ? !row.getCanSelect() : false}
  {indeterminate}
  {onclick}
/>
