<script lang="ts" module>
  export const rowsVariants = [
    'detail',
    'tree',
    'grouping',
    'pinning',
    'actions',
    'radio',
  ] as const;
  export type RowsVariant = (typeof rowsVariants)[number];
</script>

<script lang="ts">
  import MailIcon from '@lucide/svelte/icons/mail';
  import TagIcon from '@lucide/svelte/icons/tag';
  import { renderComponent, renderSnippet } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    ST_ActionMenuItem,
    type ST_ColumnDef,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  type PersonNode = Person & { subRows?: PersonNode[] };

  /** One table per row feature; `options` go over the variant's own. */
  let {
    options = {},
    variant = 'detail',
  }: {
    options?: Partial<ST_TableOptions<PersonNode>>;
    variant?: RowsVariant;
  } = $props();

  const people: PersonNode[] = makePeople(100);
  // Five managers with three reports each, the first report with one more.
  const tree: PersonNode[] = people.slice(0, 5).map((manager, index) => ({
    ...manager,
    subRows: people.slice(10 + index * 3, 13 + index * 3).map((report, i) => ({
      ...report,
      subRows: i === 0 ? people.slice(40 + index, 41 + index) : undefined,
    })),
  }));

  let log = $state('');

  const columns: ST_ColumnDef<PersonNode>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'city', enableClickToCopy: true, header: 'City' },
    { accessorKey: 'department', header: 'Department' },
    {
      accessorKey: 'salary',
      AggregatedCell: ({ cell }) =>
        renderSnippet(salaryTotal, cell.getValue<number>()),
      aggregationFn: 'sum',
      header: 'Salary',
    },
  ];

  const variantOptions: Record<
    RowsVariant,
    Partial<ST_TableOptions<PersonNode>>
  > = {
    actions: {
      enableCellActions: true,
      enableClickToCopy: 'context-menu',
      enableRowActions: true,
      renderCellActionMenuItems: ({ cell, closeMenu, internalMenuItems }) => [
        ...internalMenuItems,
        renderComponent(ST_ActionMenuItem, {
          icon: renderComponent(TagIcon, {}),
          label: 'Log value',
          onclick: () => {
            log = `value ${cell.getValue()}`;
            closeMenu();
          },
        }),
      ],
      renderRowActionMenuItems: ({ closeMenu, row }) => [
        renderComponent(ST_ActionMenuItem, {
          icon: renderComponent(MailIcon, {}),
          label: 'Send email',
          onclick: () => {
            log = `email ${row.original.firstName} ${row.original.lastName}`;
            closeMenu();
          },
        }),
        renderComponent(ST_ActionMenuItem, {
          icon: renderComponent(TagIcon, {}),
          label: 'Log city',
          onclick: () => {
            log = `city ${row.original.city}`;
            closeMenu();
          },
        }),
      ],
    },
    detail: {
      enableRowNumbers: true,
      renderDetailPanel: ({ row }) => renderSnippet(detail, row.original),
    },
    grouping: {
      enableGrouping: true,
      initialState: { grouping: ['department'] },
    },
    pinning: { enableRowPinning: true },
    radio: { enableMultiRowSelection: false, enableRowSelection: true },
    tree: { data: tree, enableExpanding: true },
  };

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<PersonNode>({
    columns,
    data: people,
    ...variantOptions[variant],
    ...options,
  });

  const selected = $derived(
    table.getSelectedRowModel().rows.map((row) => row.original.firstName),
  );
</script>

{#snippet detail(person: PersonNode)}
  <div class="flex flex-col gap-1" data-testid="detail-panel">
    <span class="font-medium">{person.firstName} {person.lastName}</span>
    <span class="text-muted-foreground">
      {person.skill} in {person.department}, {person.city}
    </span>
  </div>
{/snippet}

{#snippet salaryTotal(value: number)}
  <span class="font-medium tabular-nums">
    Total {value.toLocaleString('en-US')}
  </span>
{/snippet}

<div class="flex gap-4 text-sm text-muted-foreground">
  <output data-testid="rows-log">{log}</output>
  <output data-testid="rows-selected">{selected.join(', ')}</output>
</div>
<ShadcnTable {table} />
