<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** Three static columns under `persistViewSettings`; `options` go over them. */
  let { options = {} }: { options?: Partial<ST_TableOptions<Person>> } =
    $props();

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'department', header: 'Department' },
  ];

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<Person>({
    columns,
    data: makePeople(5),
    persistViewSettings: true,
    ...options,
  });
</script>

<ShadcnTable {table} />
