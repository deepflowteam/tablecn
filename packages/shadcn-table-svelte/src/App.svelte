<script lang="ts">
  import { renderSnippet } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';
  import DefaultsDemo from './DefaultsDemo.svelte';
  import DraggingDemo, {
    draggingVariants,
    type DraggingVariant,
  } from './DraggingDemo.svelte';
  import EditingDemo, {
    editingModes,
    type EditingMode,
  } from './EditingDemo.svelte';
  import FiltersDemo from './FiltersDemo.svelte';
  import RowsDemo, { rowsVariants, type RowsVariant } from './RowsDemo.svelte';
  import VirtualColumnsDemo, {
    virtualColumnCount,
  } from './VirtualColumnsDemo.svelte';

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', footer: 'Total', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'city', header: 'City' },
    {
      accessorKey: 'salary',
      Cell: ({ cell }) => renderSnippet(salary, cell.getValue<number>()),
      Footer: ({ table }) =>
        renderSnippet(
          salary,
          table
            .getFilteredRowModel()
            .rows.reduce((sum, row) => sum + row.original.salary, 0),
        ),
      header: 'Salary',
    },
  ];

  let people = $state(makePeople(100));
  let loading = $state(false);

  const paged = createShadcnTable({
    columnFilterDisplayMode: 'subheader',
    columns,
    get data() {
      return people;
    },
    enableRowSelection: true,
    state: {
      get showLoadingOverlay() {
        return loading;
      },
      get showProgressBars() {
        return loading;
      },
    },
  });

  const virtual = createShadcnTable({
    columns,
    data: makePeople(10_000),
    enablePagination: false,
    enableRowVirtualization: true,
  });

  // The view (density, column order, pinning, visibility, settings, page
  // size) is stored under the table id and comes back on reload.
  const layout = createShadcnTable({
    columns,
    data: makePeople(40),
    enableCellOverflowTooltip: true,
    enableStickyHeader: true,
    id: 'demo-layout',
    layoutMode: 'grid',
    paginationDisplayMode: 'compact',
    persistViewSettings: true,
    stTableContainerProps: { style: 'max-height: 20rem' },
  });

  const filterModes = ['subheader', 'popover', 'chips'] as const;
  let filterMode = $state<(typeof filterModes)[number]>('subheader');

  let rowsVariant = $state<RowsVariant>('detail');

  let editingMode = $state<EditingMode>('modal');

  let draggingVariant = $state<DraggingVariant>('columns');

  const selectedCount = $derived(
    Object.keys(paged.atoms.rowSelection.get()).length,
  );
</script>

{#snippet salary(value: number)}
  <span class="font-mono tabular-nums">${value.toLocaleString('en-US')}</span>
{/snippet}

<main class="mx-auto flex max-w-5xl flex-col gap-8 p-6">
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">
      Toolbars, column actions, pinning, resizing, footer
    </h2>
    <div class="flex items-center gap-4 text-sm text-muted-foreground">
      <span data-testid="selected-count">{selectedCount} selected</span>
      <label class="flex items-center gap-1.5">
        <input bind:checked={loading} type="checkbox" />
        Loading
      </label>
    </div>
    <ShadcnTable table={paged} />
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">10,000 rows, virtualized</h2>
    <ShadcnTable table={virtual} />
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">Filters: every variant</h2>
    <label class="flex items-center gap-1.5 text-sm text-muted-foreground">
      Filter display mode
      <select bind:value={filterMode} class="rounded border px-1 py-0.5">
        {#each filterModes as mode (mode)}
          <option value={mode}>{mode}</option>
        {/each}
      </select>
    </label>
    {#key filterMode}
      <FiltersDemo mode={filterMode} />
    {/key}
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">Rows: expanding, pinning, actions</h2>
    <label class="flex items-center gap-1.5 text-sm text-muted-foreground">
      Row feature
      <select bind:value={rowsVariant} class="rounded border px-1 py-0.5">
        {#each rowsVariants as variant (variant)}
          <option value={variant}>{variant}</option>
        {/each}
      </select>
    </label>
    {#key rowsVariant}
      <RowsDemo variant={rowsVariant} />
    {/key}
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">Editing and creating rows</h2>
    <label class="flex items-center gap-1.5 text-sm text-muted-foreground">
      Edit display mode
      <select bind:value={editingMode} class="rounded border px-1 py-0.5">
        {#each editingModes as mode (mode)}
          <option value={mode}>{mode}</option>
        {/each}
      </select>
    </label>
    {#key editingMode}
      <EditingDemo mode={editingMode} />
    {/key}
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">
      Dragging: column order, grouping by drop, row order
    </h2>
    <label class="flex items-center gap-1.5 text-sm text-muted-foreground">
      Drag feature
      <select bind:value={draggingVariant} class="rounded border px-1 py-0.5">
        {#each draggingVariants as variant (variant)}
          <option value={variant}>{variant}</option>
        {/each}
      </select>
    </label>
    {#key draggingVariant}
      <DraggingDemo variant={draggingVariant} />
    {/key}
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">
      Layout: grid, sticky header, compact pagination, stored view
    </h2>
    <ShadcnTable table={layout} />
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">
      {virtualColumnCount} columns, virtualized, the first one pinned
    </h2>
    <VirtualColumnsDemo />
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">Defaults provider: a search icon</h2>
    <DefaultsDemo />
  </section>
</main>
