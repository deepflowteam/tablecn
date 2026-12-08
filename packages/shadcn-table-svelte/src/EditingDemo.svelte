<script lang="ts" module>
  export const editingModes = ['modal', 'row', 'cell', 'table'] as const;
  export type EditingMode = (typeof editingModes)[number];
</script>

<script lang="ts">
  import { renderSnippet } from '@tanstack/svelte-table';
  import { Button } from '@/components/ui/button';
  import * as Dialog from '@/components/ui/dialog';
  import {
    createShadcnTable,
    ShadcnTable,
    ST_EditActionButtons,
    ST_Render,
    type ST_Cell,
    type ST_ColumnDef,
    type ST_Renderable,
    type ST_Row,
    type ST_TableInstance,
    type ST_TableOptions,
  } from '@/components/ui/shadcn-table';
  import { makePeople, type Person } from './data';

  /** One table per edit mode; `options` go over the mode's own. */
  let {
    count = 20,
    createMode,
    customDialog = false,
    mode = 'modal',
    options = {},
  }: {
    count?: number;
    createMode?: 'modal' | 'row';
    /** The modal shows `renderEditRowDialogContent` instead of the built-in form. */
    customDialog?: boolean;
    mode?: EditingMode;
    options?: Partial<ST_TableOptions<Person>>;
  } = $props();

  // svelte-ignore state_referenced_locally (the demo starts from `count` rows)
  let people = $state.raw(makePeople(count));
  let log = $state('');
  let validationErrors = $state<Record<string, string | undefined>>({});

  const validate = (values: Record<string, unknown>) => ({
    firstName: values.firstName ? undefined : 'First name is required',
  });
  const isValid = (values: Record<string, unknown>) => {
    validationErrors = validate(values);
    return !validationErrors.firstName;
  };

  const saveCell = (cell: ST_Cell<Person>, value: string) => {
    people = people.map((person, index) =>
      index === cell.row.index ? { ...person, [cell.column.id]: value } : person,
    );
  };

  const columns: ST_ColumnDef<Person>[] = [
    {
      accessorKey: 'firstName',
      header: 'First name',
      stEditTextFieldProps: () => ({
        error: !!validationErrors.firstName,
        helperText: validationErrors.firstName,
        required: true,
      }),
    },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'city', enableEditing: false, header: 'City' },
    {
      accessorKey: 'department',
      editSelectOptions: ['Design', 'Engineering', 'Finance', 'Support'],
      editVariant: 'select',
      header: 'Department',
    },
  ];

  // svelte-ignore state_referenced_locally (a table keeps the options it was created with)
  const table = createShadcnTable<Person>({
    columns,
    createDisplayMode: createMode ?? (mode === 'modal' ? 'modal' : 'row'),
    get data() {
      return people;
    },
    // Cancel and Save need more room than the edit button the column is sized for.
    displayColumnDefOptions: { 'st-row-actions': { size: 100 } },
    editDisplayMode: mode,
    // The second row is read-only.
    enableEditing: (row) => row.index !== 1,
    onCreatingRowCancel: () => {
      validationErrors = {};
      log = 'create cancelled';
    },
    onCreatingRowSave: ({ exitCreatingMode, values }) => {
      if (!isValid(values)) return;
      people = [{ ...makePeople(1)[0], ...values }, ...people];
      log = `created ${values.firstName} ${values.lastName}`;
      exitCreatingMode();
    },
    onEditingRowCancel: ({ row }) => {
      validationErrors = {};
      log = `cancelled ${row.original.firstName}`;
    },
    onEditingRowSave: ({ exitEditingMode, row, values }) => {
      if (!isValid(values)) return;
      people = people.map((person, index) =>
        index === row.index ? { ...person, ...values } : person,
      );
      log = `saved ${values.firstName} ${values.lastName}`;
      exitEditingMode();
    },
    renderEditRowDialogContent: customDialog
      ? ({ internalEditComponents, row }) =>
          renderSnippet(dialogContent, { internalEditComponents, row })
      : undefined,
    renderTopToolbarCustomActions: ({ table }) =>
      renderSnippet(createButton, table),
    // Cell and table editing have no save button: a field saves when it loses focus.
    stEditTextFieldProps:
      mode === 'cell' || mode === 'table'
        ? ({ cell }) => ({
            onblur: (event) =>
              saveCell(cell, (event.target as HTMLInputElement).value),
          })
        : undefined,
    ...options,
  });
</script>

{#snippet createButton(table: ST_TableInstance<Person>)}
  <Button onclick={() => table.setCreatingRow(true)} size="sm">
    Create new
  </Button>
{/snippet}

{#snippet dialogContent({
  internalEditComponents,
  row,
}: {
  internalEditComponents: ST_Renderable[];
  row: ST_Row<Person>;
})}
  <Dialog.Header>
    <Dialog.Title>Edit {row.original.firstName}</Dialog.Title>
  </Dialog.Header>
  <div class="flex flex-col gap-4" data-testid="custom-dialog">
    {#each internalEditComponents as component, index (index)}
      <ST_Render value={component} />
    {/each}
  </div>
  <Dialog.Footer>
    <ST_EditActionButtons {row} variant="text" />
  </Dialog.Footer>
{/snippet}

<output class="text-sm text-muted-foreground" data-testid="editing-log">
  {log}
</output>
<ShadcnTable {table} />
