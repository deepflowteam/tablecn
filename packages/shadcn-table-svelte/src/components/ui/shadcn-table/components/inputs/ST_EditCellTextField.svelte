<script lang="ts" generics="TData extends ST_RowData">
  import { type Select as SelectPrimitive } from 'bits-ui';
  import { cn } from '@/lib/utils';
  import * as Field from '@/components/ui/field';
  import { Input } from '@/components/ui/input';
  import { Label } from '@/components/ui/label';
  import * as Select from '@/components/ui/select';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import {
    type InputProps,
    type ST_Cell,
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import {
    getValueAndLabel,
    parseFromValuesOrFunc,
  } from '@/components/ui/shadcn-table/shared/utils/utils';

  type TextFieldProps = InputProps & {
    /** Marks the input invalid (aria-invalid) and colors the helper text. */
    error?: boolean;
    helperText?: ST_Renderable;
  };
  type InputEvent<E extends Event> = E & { currentTarget: HTMLInputElement };

  let { cell, ...rest }: TextFieldProps & { cell: ST_Cell<TData> } = $props();

  const id = $props.id();
  const helperId = `${id}-helper`;

  const table = $derived(cell.table);
  const options = $derived(table.options);
  const column = $derived(cell.column);
  const row = $derived(cell.row);
  const columnDef = $derived(column.columnDef);
  const args = $derived({ cell, column, row, table });

  // svelte-ignore state_referenced_locally (the field starts from the cell's value and then holds its own)
  let value = $state(cell.getValue<string>());
  let completesComposition = true;
  // onblur fires only while the select menu is closed.
  let open = $state(false);
  let controlElement = $state<HTMLElement | null>(null);

  $effect(() => {
    if (controlElement) {
      table.refs.editInputRefs.current[column.id] =
        controlElement as HTMLInputElement;
    }
  });

  const merged = $derived.by(() => {
    const { error, helperText, ...textFieldProps }: TextFieldProps = {
      ...parseFromValuesOrFunc(options.stEditTextFieldProps, args),
      ...parseFromValuesOrFunc(columnDef.stEditTextFieldProps, args),
      ...rest,
    };
    return { error, helperText, textFieldProps };
  });
  const error = $derived(merged.error);
  const helperText = $derived(merged.helperText);
  const textFieldProps = $derived(merged.textFieldProps);

  const hasHelper = $derived(!(helperText == null || helperText === ''));
  const describedBy = $derived(
    [textFieldProps['aria-describedby'], hasHelper ? helperId : undefined]
      .filter(Boolean)
      .join(' ') || undefined,
  );

  const isSelectEdit = $derived(columnDef.editVariant === 'select');
  const selectItems = $derived(
    parseFromValuesOrFunc(columnDef.editSelectOptions, args)?.map((option) =>
      getValueAndLabel(option),
    ) ?? [],
  );
  const isEditDisabled = $derived(
    parseFromValuesOrFunc(columnDef.enableEditing, row) === false,
  );

  const isCreating = $derived(table.atoms.creatingRow.get()?.id === row.id);
  const isFormMode = $derived(
    ['custom', 'modal'].includes(
      (isCreating ? options.createDisplayMode : options.editDisplayMode) ?? '',
    ),
  );
  const placeholder = $derived(isFormMode ? undefined : columnDef.header);

  const saveInputValueToRowCache = (newValue: string) => {
    (row._valuesCache as Record<string, unknown>)[column.id] = newValue;
    if (table.atoms.creatingRow.get()?.id === row.id) {
      table.setCreatingRow(row);
    } else if (table.atoms.editingRow.get()?.id === row.id) {
      table.setEditingRow(row);
    }
  };

  const handleBlur = (event: InputEvent<FocusEvent>) => {
    textFieldProps.onblur?.(event);
    // A closing dialog takes the focus after its row is cleared: that blur
    // must not write the cancelled value back.
    if (
      isFormMode &&
      !isCreating &&
      table.atoms.editingRow.get()?.id !== row.id
    ) {
      return;
    }
    saveInputValueToRowCache(value);
    table.setEditingCell(null);
  };

  const handleInput = (event: InputEvent<Event>) => {
    textFieldProps.oninput?.(event);
    value = event.currentTarget.value;
  };

  const handleEnterKeyDown = (event: InputEvent<KeyboardEvent>) => {
    textFieldProps.onkeydown?.(event);
    if (event.key === 'Enter' && !event.shiftKey && completesComposition) {
      table.refs.editInputRefs.current?.[column.id]?.blur();
    }
  };

  // The select has no input of its own: its handlers get an event whose
  // target is { name, value }.
  const withSelectTarget = <E extends Event>(event: E, newValue: string) => {
    Object.defineProperty(event, 'target', {
      value: { name: column.id, value: newValue },
      writable: true,
    });
    return event as unknown as InputEvent<E>;
  };

  const handleSelect = (newValue: string) => {
    textFieldProps.onchange?.(withSelectTarget(new Event('change'), newValue));
    value = newValue;
    saveInputValueToRowCache(newValue);
  };
</script>

{#snippet control()}
  {#if isSelectEdit}
    <Select.Root
      name={column.id}
      bind:open
      type="single"
      bind:value={() => value ?? '', handleSelect}
    >
      <!-- No Enter-to-save here: Enter opens the select. -->
      <Select.Trigger
        disabled={isEditDisabled}
        {id}
        size="sm"
        {...textFieldProps as unknown as SelectPrimitive.TriggerProps}
        aria-describedby={describedBy}
        aria-invalid={error || textFieldProps['aria-invalid']}
        class={cn('w-full', textFieldProps.class)}
        onblur={(event: FocusEvent) => {
          if (!open) {
            handleBlur(withSelectTarget(event, value));
          }
        }}
        onclick={(event: MouseEvent) => {
          event.stopPropagation();
          textFieldProps.onclick?.(event as InputEvent<MouseEvent>);
        }}
        onkeydown={(event: KeyboardEvent) =>
          textFieldProps.onkeydown?.(event as InputEvent<KeyboardEvent>)}
        bind:ref={controlElement}
      >
        <span class="line-clamp-1" data-slot="select-value">
          {selectItems.find((item) => item.value === value)?.label ??
            (value || placeholder)}
        </span>
      </Select.Trigger>
      <Select.Content>
        {#if textFieldProps.children}
          {@render textFieldProps.children()}
        {:else}
          {#each selectItems as { label, value: itemValue } (itemValue)}
            <Select.Item {label} value={itemValue}>{label}</Select.Item>
          {/each}
        {/if}
      </Select.Content>
    </Select.Root>
  {:else}
    <Input
      autocomplete="off"
      disabled={isEditDisabled}
      {id}
      name={column.id}
      {placeholder}
      value={value ?? ''}
      {...textFieldProps as Omit<InputProps, 'files' | 'type'>}
      aria-describedby={describedBy}
      aria-invalid={error || textFieldProps['aria-invalid']}
      onblur={handleBlur}
      onclick={(event) => {
        event.stopPropagation();
        textFieldProps.onclick?.(event);
      }}
      oncompositionend={() => (completesComposition = true)}
      oncompositionstart={() => (completesComposition = false)}
      oninput={handleInput}
      onkeydown={handleEnterKeyDown}
      bind:ref={controlElement}
    />
  {/if}
{/snippet}

{#snippet helper()}
  {#if hasHelper && error}
    <Field.Error id={helperId}><ST_Render value={helperText} /></Field.Error>
  {:else if hasHelper}
    <Field.Description id={helperId}>
      <ST_Render value={helperText} />
    </Field.Description>
  {/if}
{/snippet}

{#if columnDef.Edit}
  <ST_Render value={columnDef.Edit(args)} />
{:else if isFormMode}
  <Field.Field data-invalid={error || undefined}>
    <Label for={textFieldProps.id ?? id}>{columnDef.header}</Label>
    {@render control()}
    {@render helper()}
  </Field.Field>
{:else if hasHelper}
  <Field.Field class="gap-1" data-invalid={error || undefined}>
    {@render control()}
    {@render helper()}
  </Field.Field>
{:else}
  {@render control()}
{/if}
