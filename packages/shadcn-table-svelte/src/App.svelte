<script lang="ts">
  import { renderSnippet } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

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
</main>
