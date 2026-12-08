<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import * as Command from '@/components/ui/command';
  import {
    type ST_Column,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnLabel } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';

  /**
   * A searchable column list rendered inline, for a popover with
   * `gap-0 overflow-hidden p-0` and a maximum height.
   */
  let {
    columns,
    onPick,
    placeholder,
    table,
    trailing,
  }: {
    columns: readonly ST_Column<TData>[];
    onPick: (column: ST_Column<TData>) => void;
    placeholder: string;
    table: ST_TableInstance<TData>;
    /** Rendered under the list, such as a "Delete all filters" action. */
    trailing?: Snippet;
  } = $props();
</script>

<Command.Root class="min-h-0 flex-1">
  <Command.Input autofocus {placeholder} />
  <Command.List class="max-h-none min-h-0 flex-1">
    <Command.Empty class="py-4 text-xs">
      {table.options.localization.noColumns}
    </Command.Empty>
    {#each columns as column (column.id)}
      <Command.Item
        keywords={[getColumnLabel(column)]}
        onSelect={() => onPick(column)}
        value={column.id}
      >
        <ST_ColumnIcon {column} />
        {getColumnLabel(column)}
      </Command.Item>
    {/each}
  </Command.List>
</Command.Root>
{@render trailing?.()}
