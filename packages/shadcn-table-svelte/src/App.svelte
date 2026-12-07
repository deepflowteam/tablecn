<script lang="ts">
  import { renderSnippet } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'city', header: 'City' },
    {
      accessorKey: 'salary',
      header: 'Salary',
      Cell: ({ cell }) => renderSnippet(salary, cell.getValue<number>()),
    },
  ];

  let people = $state(makePeople(100));

  const paged = createShadcnTable({
    columns,
    get data() {
      return people;
    },
    enableRowSelection: true,
    initialState: { showColumnFilters: true },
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
    <h2 class="text-lg font-semibold">Paginated, selectable, filterable</h2>
    <p class="text-sm text-muted-foreground" data-testid="selected-count">
      {selectedCount} selected
    </p>
    <ShadcnTable table={paged} />
  </section>
  <section class="flex flex-col gap-2">
    <h2 class="text-lg font-semibold">10,000 rows, virtualized</h2>
    <ShadcnTable table={virtual} />
  </section>
</main>
