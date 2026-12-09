<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** Server-side pagination: 200 rows, one page of 10 loaded at a time. */
  const rowCount = 200;

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
  ];

  const loadPage = (pageIndex: number): Person[] =>
    makePeople(10).map((person, i) => ({
      ...person,
      firstName: `Row ${pageIndex * 10 + i + 1}`,
    }));

  let people = $state.raw(loadPage(0));

  const table = createShadcnTable<Person>({
    columns,
    get data() {
      return people;
    },
    manualPagination: true,
    rowCount,
  });

  const pageIndex = $derived(table.atoms.pagination.get().pageIndex);

  // The page arrives a task after the request, as from a server.
  $effect(() => {
    const requested = pageIndex;
    const timeout = setTimeout(() => (people = loadPage(requested)));
    return () => clearTimeout(timeout);
  });
</script>

<output data-testid="server-page-index">{pageIndex}</output>
<ShadcnTable {table} />
