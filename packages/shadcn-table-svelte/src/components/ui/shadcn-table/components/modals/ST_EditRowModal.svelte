<script lang="ts" generics="TData extends ST_RowData = ST_RowData">
  import { renderComponent } from '@tanstack/svelte-table';
  import { cn } from '@/lib/utils';
  import * as Dialog from '@/components/ui/dialog';
  import * as Field from '@/components/ui/field';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_EditActionButtons from '@/components/ui/shadcn-table/components/buttons/ST_EditActionButtons.svelte';
  import ST_EditCellTextField from '@/components/ui/shadcn-table/components/inputs/ST_EditCellTextField.svelte';
  import { getSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';
  import {
    type DialogProps,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let { open, ...rest }: Partial<DialogProps> & { open: boolean } = $props();

  const table = getSTContext<TData>();
  const options = $derived(table.options);

  // The dialog keeps the last row while it plays its exit state after the row
  // is cleared.
  let last: { isCreating: boolean; row: ST_Row<TData> } | null = null;
  const shown = $derived.by(() => {
    const creatingRow = table.atoms.creatingRow.get();
    const liveRow = creatingRow ?? table.atoms.editingRow.get();
    if (liveRow) last = { isCreating: !!creatingRow, row: liveRow };
    return last;
  });
  const row = $derived(shown?.row);
  const isCreating = $derived(!!shown?.isCreating);

  const dialogProps = $derived.by(() => {
    if (!row) return { contentProps: {}, onOpenChange: undefined };
    const { onOpenChange, ...contentProps }: Partial<DialogProps> = {
      ...parseFromValuesOrFunc(options.stEditRowDialogProps, { row, table }),
      ...(isCreating &&
        parseFromValuesOrFunc(options.stCreateRowModalProps, { row, table })),
      ...rest,
    };
    return { contentProps, onOpenChange };
  });

  const editCells = $derived(
    row
      ?.getAllCells()
      .filter((cell) => cell.column.columnDef.columnDefType === 'data') ?? [],
  );

  const customContent = $derived.by(() => {
    if (!row) return undefined;
    const contentArgs = {
      internalEditComponents: editCells.map((cell) =>
        // `Cell` is invariant in `TData`; the field takes any cell.
        renderComponent(ST_EditCellTextField, { cell } as never),
      ),
      row,
      table,
    };
    return (
      ((isCreating && options.renderCreateRowDialogContent?.(contentArgs)) ||
        options.renderEditRowDialogContent?.(contentArgs)) ??
      undefined
    );
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) return;
    const creatingRow = table.atoms.creatingRow.get();
    const liveRow = creatingRow ?? table.atoms.editingRow.get();
    if (!liveRow) return;
    if (creatingRow) {
      options.onCreatingRowCancel?.({ row: liveRow, table });
      table.setCreatingRow(null);
    } else {
      options.onEditingRowCancel?.({ row: liveRow, table });
      table.setEditingRow(null);
    }
    liveRow._valuesCache = {} as ST_Row<TData>['_valuesCache'];
    dialogProps.onOpenChange?.(nextOpen);
  };
</script>

{#if row}
  <Dialog.Root bind:open={() => open, handleOpenChange}>
    <Dialog.Content
      showCloseButton={false}
      {...dialogProps.contentProps}
      class={cn('max-h-[calc(100%-4rem)]', dialogProps.contentProps.class)}
    >
      {#if customContent !== undefined}
        <ST_Render value={customContent} />
      {:else}
        <Dialog.Header>
          <Dialog.Title>{options.localization.edit}</Dialog.Title>
        </Dialog.Header>
        <div class="min-h-0 overflow-y-auto">
          <form onsubmit={(event) => event.preventDefault()}>
            <Field.Group>
              {#each editCells as cell (cell.id)}
                <ST_EditCellTextField {cell} />
              {/each}
            </Field.Group>
          </form>
        </div>
        <Dialog.Footer>
          <ST_EditActionButtons {row} variant="text" />
        </Dialog.Footer>
      {/if}
    </Dialog.Content>
  </Dialog.Root>
{/if}
