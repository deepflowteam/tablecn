<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
    type ST_Icons,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** A small table created below `DefaultsDemo`'s provider. */
  let { icons, label }: { icons?: Partial<ST_Icons>; label: string } =
    $props();

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
  ];

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<Person>({
    columns,
    data: makePeople(5),
    enablePagination: false,
    icons,
  });
</script>

<section aria-label={label} class="flex flex-col gap-1">
  <h3 class="text-sm font-medium">{label}</h3>
  <ShadcnTable {table} />
</section>
