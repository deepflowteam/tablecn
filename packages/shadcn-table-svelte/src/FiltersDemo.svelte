<script lang="ts">
  import { renderSnippet } from '@tanstack/svelte-table';
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** One table with every filter variant, in the display mode given. */
  let {
    mode = 'subheader',
  }: { mode?: ST_TableOptions<Person>['columnFilterDisplayMode'] } = $props();

  const pad = (value: number) => String(value).padStart(2, '0');
  const day = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = (date: Date) =>
    `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', filterVariant: 'text', header: 'First name' },
    { accessorKey: 'city', filterVariant: 'autocomplete', header: 'City' },
    {
      accessorKey: 'department',
      filterVariant: 'select',
      header: 'Department',
    },
    { accessorKey: 'skill', filterVariant: 'multi-select', header: 'Skill' },
    { accessorKey: 'salary', filterVariant: 'range', header: 'Salary' },
    { accessorKey: 'age', filterVariant: 'range-slider', header: 'Age' },
    {
      accessorFn: (row) => String(row.active),
      filterVariant: 'checkbox',
      header: 'Active',
      id: 'active',
    },
    {
      accessorKey: 'startDate',
      Cell: ({ cell }) => renderSnippet(text, day(cell.getValue<Date>())),
      filterVariant: 'date',
      header: 'Start date',
    },
    {
      accessorFn: (row) => row.startDate,
      Cell: ({ cell }) => renderSnippet(text, day(cell.getValue<Date>())),
      filterVariant: 'date-range',
      header: 'Start range',
      id: 'startRange',
      size: 320,
    },
    {
      accessorKey: 'lastLogin',
      Cell: ({ cell }) =>
        renderSnippet(
          text,
          `${day(cell.getValue<Date>())} ${time(cell.getValue<Date>())}`,
        ),
      filterVariant: 'datetime',
      header: 'Last login',
      size: 240,
    },
    {
      accessorFn: (row) => row.lastLogin,
      Cell: ({ cell }) =>
        renderSnippet(
          text,
          `${day(cell.getValue<Date>())} ${time(cell.getValue<Date>())}`,
        ),
      filterVariant: 'datetime-range',
      header: 'Login range',
      id: 'loginRange',
      size: 320,
    },
    {
      accessorKey: 'shiftStart',
      Cell: ({ cell }) => renderSnippet(text, time(cell.getValue<Date>())),
      filterVariant: 'time',
      header: 'Shift start',
    },
    {
      accessorFn: (row) => row.shiftStart,
      Cell: ({ cell }) => renderSnippet(text, time(cell.getValue<Date>())),
      filterVariant: 'time-range',
      header: 'Shift range',
      id: 'shiftRange',
      size: 320,
    },
  ];

  // svelte-ignore state_referenced_locally (a table keeps the display mode it was created with)
  const table = createShadcnTable({
    columnFilterDisplayMode: mode,
    columns,
    data: makePeople(100),
    enableFacetedValues: true,
    initialState: { showColumnFilters: true },
  });
</script>

{#snippet text(value: string)}
  <span class="tabular-nums">{value}</span>
{/snippet}

<ShadcnTable {table} />
