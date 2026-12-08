<script lang="ts" generics="TData extends ST_RowData">
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import ST_FilterPickerPopover from '@/components/ui/shadcn-table/components/toolbar/ST_FilterPickerPopover.svelte';

  /** The toolbar filter button: opens the column picker of the chips mode. */
  let { table }: { table: ST_TableInstance<TData> } = $props();
</script>

<ST_FilterPickerPopover {table} variant="icon" />
