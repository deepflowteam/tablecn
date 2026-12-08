<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import * as Popover from '@/components/ui/popover';
  import {
    type ST_Column,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import {
    describeFilterMode,
    getColumnLabel,
    isEmptyFilterMode,
    summarizeFilterValue,
  } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';
  import ST_FilterEditor from '@/components/ui/shadcn-table/components/toolbar/ST_FilterEditor.svelte';
  import {
    closeFilterEditor,
    filterEditorClassName,
    focusFilterInput,
  } from '@/components/ui/shadcn-table/components/toolbar/ST_HeaderFilterEditor.svelte';

  /** One chip of `ST_FilterChips`: the column, its mode and value, and its editor. */
  let {
    column,
    open,
    table,
  }: {
    column: ST_Column<TData>;
    open: boolean;
    table: ST_TableInstance<TData>;
  } = $props();

  const mode = $derived(describeFilterMode(column));
  const emptyMode = $derived(!!mode && isEmptyFilterMode(column));
  const summary = $derived(summarizeFilterValue(column));
</script>

<Popover.Root
  bind:open={
    () => open,
    (next) =>
      table.setFilterChips((old) => ({
        ...old,
        openAnchor: next ? 'chip' : null,
        openColumnId: next ? column.id : null,
      }))
  }
>
  <Popover.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        data-filter-chip={column.id}
        size="sm"
        type="button"
        variant="secondary"
      >
        <ST_ColumnIcon class="text-current" {column} />
        <span class="max-w-45 truncate">
          {getColumnLabel(column)}{#if mode && (emptyMode || summary)}<span
              class="font-normal">{' '}{mode}</span
            >{/if}{#if summary}<span class="font-normal">: {summary}</span>{/if}
        </span>
        <table.options.icons.ExpandMoreIcon />
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content
    align="start"
    class={filterEditorClassName(column)}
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
</Popover.Root>
