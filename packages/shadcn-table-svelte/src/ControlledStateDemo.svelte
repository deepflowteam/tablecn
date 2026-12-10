<script lang="ts">
  import {
    functionalUpdate,
    type GroupingState,
    type PaginationState,
  } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** The parent holds pagination and grouping; the table reports changes. */
  const people = makePeople(50).map((person, i) => ({
    ...person,
    firstName: `Row ${i + 1}`,
  }));

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
  ];

  let pagination = $state.raw<PaginationState>({ pageIndex: 0, pageSize: 10 });
  let grouping = $state.raw<GroupingState>([]);

  const table = createShadcnTable<Person>({
    columns,
    data: people,
    enableGrouping: true,
    onGroupingChange: (updater) => {
      grouping = functionalUpdate(updater, grouping);
    },
    onPaginationChange: (updater) => {
      pagination = functionalUpdate(updater, pagination);
    },
    state: {
      get grouping() {
        return grouping;
      },
      get pagination() {
        return pagination;
      },
    },
  });
</script>

<output data-testid="parent-page-index">{pagination.pageIndex}</output>
<output data-testid="parent-grouping">{grouping.join(',')}</output>
<output data-testid="table-grouping">
  {table.atoms.grouping.get().join(',')}
</output>
<button onclick={() => (pagination = { ...pagination, pageIndex: 3 })}>
  Parent page 4
</button>
<button onclick={() => (grouping = [])}>Parent ungroup</button>
<ShadcnTable {table} />
