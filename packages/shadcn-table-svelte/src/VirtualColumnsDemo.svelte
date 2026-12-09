<script lang="ts" module>
  export const virtualColumnCount = 150;
</script>

<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';

  type Cells = Record<string, string>;

  /** A wide table with column virtualization; `options` go over its own. */
  let { options = {} }: { options?: Partial<ST_TableOptions<Cells>> } = $props();

  const columns: ST_ColumnDef<Cells>[] = Array.from(
    { length: virtualColumnCount },
    (_, index) => ({
      accessorKey: `c${index + 1}`,
      footer: `Footer ${index + 1}`,
      header: `Column ${index + 1}`,
      size: 140,
    }),
  );
  const data: Cells[] = Array.from({ length: 50 }, (_, row) =>
    Object.fromEntries(
      columns.map((_, index) => [`c${index + 1}`, `R${row + 1} C${index + 1}`]),
    ),
  );

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<Cells>({
    columns,
    data,
    enableColumnVirtualization: true,
    initialState: { columnPinning: { end: [], start: ['c1'] } },
    stTableContainerProps: { style: 'max-height: 24rem' },
    ...options,
  });
</script>

<ShadcnTable {table} />
