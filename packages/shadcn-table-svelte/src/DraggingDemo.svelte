<script lang="ts" module>
  export const draggingVariants = ['columns', 'rows'] as const;
  export type DraggingVariant = (typeof draggingVariants)[number];
</script>

<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** One table per drag feature; `options` go over the variant's own. */
  let {
    options = {},
    variant = 'columns',
  }: {
    options?: Partial<ST_TableOptions<Person>>;
    variant?: DraggingVariant;
  } = $props();

  let people = $state.raw(makePeople(20));

  // City takes no drop; it shows the locked overlay while another column drags.
  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'city', enableColumnOrdering: false, header: 'City' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'salary', header: 'Salary' },
  ];

  const variantOptions: Record<
    DraggingVariant,
    Partial<ST_TableOptions<Person>>
  > = {
    columns: {
      enableColumnDragging: true,
      enableColumnOrdering: true,
      enableColumnPinning: true,
      enableGrouping: true,
      enableSortPopover: true,
      showColumnDragHandle: true,
    },
    rows: {
      enablePagination: false,
      enableRowOrdering: true,
      enableRowPinning: true,
      enableSorting: false,
      stRowDragHandleProps: ({ table }) => ({
        ondragend: () => {
          const draggingRow = table.atoms.draggingRow.get();
          const hoveredRow = table.atoms.hoveredRow.get();
          if (!draggingRow || hoveredRow?.index === undefined) return;
          const next = [...people];
          next.splice(hoveredRow.index, 0, ...next.splice(draggingRow.index, 1));
          people = next;
        },
      }),
    },
  };

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<Person>({
    columns,
    get data() {
      return people;
    },
    ...variantOptions[variant],
    ...options,
  });

  const order = $derived(
    table
      .getVisibleLeafColumns()
      .map((column) => column.id)
      .join(','),
  );
</script>

<div class="flex gap-4 text-sm text-muted-foreground">
  <output data-testid="dragging-order">{order}</output>
  <output data-testid="dragging-grouping">
    {table.atoms.grouping.get().join(',')}
  </output>
  <output data-testid="dragging-sorting">
    {table.atoms.sorting
      .get()
      .map((rule) => `${rule.id}:${rule.desc ? 'desc' : 'asc'}`)
      .join(',')}
  </output>
</div>
<ShadcnTable {table} />
