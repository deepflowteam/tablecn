<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import * as Popover from '@/components/ui/popover';
  import * as Select from '@/components/ui/select';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_RowData,
    type ST_SortingState,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnLabel } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_ColumnPicker from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnPicker.svelte';
  import { useST_TouchDrag } from '@/components/ui/shadcn-table/hooks/useST_TouchDrag.svelte';

  const pickerClassName =
    'max-h-[min(24rem,var(--bits-popover-content-available-height))] w-65 gap-0 overflow-hidden p-0';

  /**
   * The sort editor: one row per sort rule with a drag handle, a column and a
   * direction select and a remove button, plus "Add sort" and "Delete sort".
   * With no sort it opens the column picker instead.
   */
  let {
    table,
    variant = 'button',
  }: {
    table: ST_TableInstance<TData>;
    /** `button` sits in the toolbar group; `chip` shows the sorts in the chip row and renders only while one exists. */
    variant?: 'button' | 'chip';
  } = $props();

  const options = $derived(table.options);
  const icons = $derived(options.icons);
  const localization = $derived(options.localization);
  const sorting = $derived(table.atoms.sorting.get());

  let open = $state(false);
  let addOpen = $state(false);
  let dragIndex = $state<number | null>(null);
  let overIndex = $state<number | null>(null);

  const sortableColumns = $derived(
    table.getAllLeafColumns().filter((column) => column.getCanSort()),
  );
  const labelFor = (id: string) => {
    const column = sortableColumns.find((candidate) => candidate.id === id);
    return column ? getColumnLabel(column) : id;
  };
  const unusedColumns = $derived(
    sortableColumns.filter(
      (column) => !sorting.some((rule) => rule.id === column.id),
    ),
  );
  const canAddSort = $derived(
    options.enableMultiSort !== false &&
      unusedColumns.length > 0 &&
      sorting.length < (options.maxMultiSortColCount ?? Infinity),
  );
  const align = $derived(variant === 'button' ? 'end' : 'start');

  const moveRule = (
    rules: ST_SortingState,
    from: number,
    to: number,
  ): ST_SortingState => {
    const next = [...rules];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
  };

  const addSort = (column: ST_Column<TData>) =>
    table.setSorting((old) => [...old, { desc: false, id: column.id }]);
  const updateRule = (index: number, patch: { desc?: boolean; id?: string }) =>
    table.setSorting((old) =>
      old.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)),
    );
  const removeRule = (index: number) =>
    table.setSorting((old) => old.filter((_, i) => i !== index));
  const endDrag = () => {
    dragIndex = null;
    overIndex = null;
  };

  // A finger drags a rule by its handle at once, with a copy of the rule
  // under it; the rule's own drop handler moves it, as for the mouse.
  let touchSource: { index: number; rule: HTMLElement | null } = {
    index: -1,
    rule: null,
  };
  const touchDrag = useST_TouchDrag({
    getGhostSource: () => touchSource.rule,
    onEnd: endDrag,
    onStart: () => {
      dragIndex = touchSource.index;
    },
  });
</script>

{#if variant === 'button' || sorting.length}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        {#if variant === 'chip'}
          <Button {...props} class="max-w-55" size="sm" variant="secondary">
            <icons.SwapVertIcon />
            <span class="truncate">
              {sorting.length === 1
                ? labelFor(sorting[0].id)
                : localization.sortsCount.replace('{n}', `${sorting.length}`)}
            </span>
            <icons.ExpandMoreIcon />
          </Button>
        {:else}
          <ST_TooltipButton
            aria-label={localization.sort}
            size="icon"
            tooltip={localization.sort}
            variant={sorting.length > 0 ? 'secondary' : 'ghost'}
            {...props}
          >
            <icons.SwapVertIcon />
          </ST_TooltipButton>
        {/if}
      {/snippet}
    </Popover.Trigger>
    {#if !sorting.length}
      <Popover.Content {align} class={pickerClassName} sideOffset={8}>
        <ST_ColumnPicker
          columns={unusedColumns}
          onPick={addSort}
          placeholder={localization.sortBy}
          {table}
        />
      </Popover.Content>
    {:else}
      <Popover.Content {align} class="w-80" sideOffset={8}>
        <ul class="flex flex-col gap-1">
          {#each sorting as rule, index (rule.id)}
            <li
              class={cn(
                'flex items-center gap-1.5 rounded-md px-1 py-0.5',
                dragIndex === index && 'opacity-50',
                overIndex === index &&
                  dragIndex !== null &&
                  dragIndex !== index &&
                  'bg-muted',
              )}
              data-sort-rule={rule.id}
              ondragend={endDrag}
              ondragover={(event) => {
                if (dragIndex === null) return;
                event.preventDefault();
                overIndex = index;
              }}
              ondrop={(event) => {
                event.preventDefault();
                const from = dragIndex;
                if (from !== null && from !== index) {
                  table.setSorting((old) => moveRule(old, from, index));
                }
                endDrag();
              }}
            >
              <span
                aria-label={localization.dragToReorder}
                class="flex cursor-grab touch-none items-center text-muted-foreground/60 hover:text-muted-foreground active:cursor-grabbing"
                draggable="true"
                ondragstart={(event) => {
                  if (event.dataTransfer) {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', String(index));
                  }
                  dragIndex = index;
                }}
                onpointerdown={(event) => {
                  touchSource = {
                    index,
                    rule: event.currentTarget.closest('li'),
                  };
                  touchDrag.onPointerDown(event);
                }}
                role="img"
              >
                <icons.DragHandleIcon class="size-3.5" />
              </span>
              <Select.Root
                onValueChange={(id) => updateRule(index, { id })}
                type="single"
                value={rule.id}
              >
                <Select.Trigger
                  aria-label={localization.sortBy}
                  class="min-w-0 flex-1 text-xs"
                  size="sm"
                >
                  {labelFor(rule.id)}
                </Select.Trigger>
                <Select.Content>
                  {#each sortableColumns.filter((column) => column.id === rule.id || !sorting.some((other) => other.id === column.id)) as column (column.id)}
                    <Select.Item
                      label={getColumnLabel(column)}
                      value={column.id}
                    />
                  {/each}
                </Select.Content>
              </Select.Root>
              <Select.Root
                onValueChange={(value) =>
                  updateRule(index, { desc: value === 'desc' })}
                type="single"
                value={rule.desc ? 'desc' : 'asc'}
              >
                <Select.Trigger
                  aria-label={labelFor(rule.id)}
                  class="w-29.5 text-xs"
                  size="sm"
                >
                  {rule.desc ? localization.descending : localization.ascending}
                </Select.Trigger>
                <Select.Content>
                  <Select.Item label={localization.ascending} value="asc" />
                  <Select.Item label={localization.descending} value="desc" />
                </Select.Content>
              </Select.Root>
              <Button
                aria-label={localization.removeSortOn.replace(
                  '{column}',
                  labelFor(rule.id),
                )}
                onclick={() => removeRule(index)}
                size="icon-xs"
                variant="ghost"
              >
                <icons.CloseIcon />
              </Button>
            </li>
          {/each}
        </ul>
        <div class="flex flex-col gap-0.5">
          {#if canAddSort}
            <Popover.Root bind:open={addOpen}>
              <Popover.Trigger>
                {#snippet child({ props })}
                  <Button
                    {...props}
                    class="justify-start"
                    size="sm"
                    variant="ghost"
                  >
                    <icons.AddIcon />
                    {localization.addSort}
                  </Button>
                {/snippet}
              </Popover.Trigger>
              <Popover.Content
                align="start"
                class={pickerClassName}
                sideOffset={8}
              >
                <ST_ColumnPicker
                  columns={unusedColumns}
                  onPick={(column) => {
                    addOpen = false;
                    addSort(column);
                  }}
                  placeholder={localization.sortBy}
                  {table}
                />
              </Popover.Content>
            </Popover.Root>
          {/if}
          <Button
            class="justify-start"
            onclick={() => {
              table.setSorting([]);
              open = false;
            }}
            size="sm"
            variant="ghost"
          >
            <icons.DeleteIcon />
            {localization.deleteSort}
          </Button>
        </div>
      </Popover.Content>
    {/if}
  </Popover.Root>
{/if}
