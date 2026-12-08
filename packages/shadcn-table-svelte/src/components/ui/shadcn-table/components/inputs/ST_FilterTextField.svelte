<script lang="ts" module>
  import { type ST_ColumnFiltersState } from '@/components/ui/shadcn-table/types';

  /** Every value the filter inputs hand to the column filter. */
  type FilterInputValue = Date | number | string | string[] | null;

  const toRangeValue = (value: unknown): [string, string] =>
    Array.isArray(value)
      ? [(value[0] as string) || '', (value[1] as string) || '']
      : ['', ''];

  const isSameFilterValue = (a: unknown, b: unknown): boolean =>
    Object.is(a, b) ||
    (a instanceof Date && b instanceof Date && a.getTime() === b.getTime()) ||
    (Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => isSameFilterValue(value, b[index])));

  /** Compares by content: a controlled parent may pass an equal new array. */
  const isSameColumnFilters = (
    a: ST_ColumnFiltersState,
    b: ST_ColumnFiltersState,
  ) =>
    a.length === b.length &&
    a.every(
      (filter, index) =>
        filter.id === b[index]?.id &&
        isSameFilterValue(filter.value, b[index]?.value),
    );

  // Shared by both comboboxes and the date picker: the inner part brings its
  // own border and focus ring, which the surrounding input group already draws.
  const nestedGroupClassName =
    'h-auto min-h-0 flex-1 rounded-none border-0 bg-transparent shadow-none dark:bg-transparent has-[[data-slot=input-group-control]:focus-visible]:border-0! has-[[data-slot=input-group-control]:focus-visible]:ring-0! focus-within:ring-0!';

  // The range picker's own parts sit in the filter box, which draws the
  // border, the background and the focus ring.
  const rangePickerClassName =
    '[&>button]:h-full [&>button]:border-0 [&>button]:bg-transparent [&>button]:shadow-none dark:[&>button]:bg-transparent [&>button]:aria-expanded:bg-transparent **:data-[slot=input-group]:h-full **:data-[slot=input-group]:border-0 **:data-[slot=input-group]:bg-transparent **:data-[slot=input-group]:shadow-none **:data-[slot=input-group]:ring-0! dark:**:data-[slot=input-group]:bg-transparent';

  // The time range keeps a box per end, side by side.
  const timeRangeClassName =
    'h-full gap-0 *:data-[slot=input-group]:not-first:border-s *:data-[slot=input-group]:not-first:rounded-none';

  const listClassName =
    'max-h-[min(18rem,var(--bits-combobox-content-available-height))] w-(--bits-combobox-anchor-width) min-w-36 p-1';
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import { onDestroy, untrack } from 'svelte';
  import { Combobox } from 'bits-ui';
  import { cn } from '@/lib/utils';
  import DatePicker, {
    type DatePickerChangeSource,
  } from '@/components/date-picker/date-picker.svelte';
  import { Badge } from '@/components/ui/badge';
  import * as InputGroup from '@/components/ui/input-group';
  import * as Select from '@/components/ui/select';
  import {
    type DropdownOption,
    type InputProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import {
    getColumnFilterInfo,
    getDefaultColumnFilterFn,
    isNumberColumn,
  } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import {
    createFilterOptions,
    getValueAndLabel,
    parseFromValuesOrFunc,
    setFilterRangeTrigger,
  } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';
  import ST_FilterOptionMenu from '@/components/ui/shadcn-table/components/menus/ST_FilterOptionMenu.svelte';
  import { useDropdownOptions } from '@/components/ui/shadcn-table/hooks/useDropdownOptions';
  import { useST_DebouncedCallback } from '@/components/ui/shadcn-table/hooks/useST_DebouncedCallback';

  let {
    header,
    rangeFilterIndex,
    ...rest
  }: InputProps & {
    header: ST_Header<TData>;
    rangeFilterIndex?: number;
  } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const icons = $derived(options.icons);
  const localization = $derived(options.localization);
  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);
  const filterVariant = $derived(columnDef.filterVariant);
  const columnFilters = $derived(table.atoms.columnFilters.get());

  // The mode name is written onto the column def from `columnFilterFns`, and
  // the faceted values follow the other filters.
  const info = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    table.atoms.globalFilter.get();
    return getColumnFilterInfo({ header, table });
  });
  const currentFilterOption = $derived(info.currentFilterOption);
  const isAutocompleteFilter = $derived(info.isAutocompleteFilter);
  const isDateFilter = $derived(info.isDateFilter);
  const isMultiSelectFilter = $derived(info.isMultiSelectFilter);
  const isRangeFilter = $derived(!!info.isRangeFilter);
  const isSelectFilter = $derived(info.isSelectFilter);

  // A date-like range is one range picker for the pair; a consumer's props
  // functions see it as the first end.
  const isDateRange = $derived(
    isDateFilter && isRangeFilter && rangeFilterIndex === undefined,
  );

  const args = $derived({
    column,
    rangeFilterIndex: isDateRange ? 0 : rangeFilterIndex,
    table,
  });

  const textFieldProps = $derived({
    ...parseFromValuesOrFunc(options.stFilterTextFieldProps, args),
    ...parseFromValuesOrFunc(columnDef.stFilterTextFieldProps, args),
    ...rest,
  } as InputProps);

  const autocompleteProps = $derived({
    ...parseFromValuesOrFunc(options.stFilterAutocompleteProps, args),
    ...parseFromValuesOrFunc(columnDef.stFilterAutocompleteProps, args),
  } as InputProps);

  const dateBoxProps = $derived({
    ...textFieldProps,
    ...(filterVariant?.startsWith('time')
      ? {
          ...parseFromValuesOrFunc(options.stFilterTimePickerProps, args),
          ...parseFromValuesOrFunc(columnDef.stFilterTimePickerProps, args),
        }
      : filterVariant?.startsWith('datetime')
        ? {
            ...parseFromValuesOrFunc(options.stFilterDateTimePickerProps, args),
            ...parseFromValuesOrFunc(
              columnDef.stFilterDateTimePickerProps,
              args,
            ),
          }
        : {
            ...parseFromValuesOrFunc(options.stFilterDatePickerProps, args),
            ...parseFromValuesOrFunc(columnDef.stFilterDatePickerProps, args),
          }),
  } as InputProps);

  const datePickerType = $derived(
    filterVariant?.startsWith('time')
      ? 'time'
      : filterVariant?.startsWith('datetime')
        ? 'datetime'
        : 'date',
  );

  const dropdownOptions = $derived(useDropdownOptions({ header, table }));

  const optionLabel = (value: string) => {
    const option = dropdownOptions?.find(
      (candidate) => getValueAndLabel(candidate).value === value,
    );
    return option === undefined ? value : getValueAndLabel(option).label;
  };

  const optionCount = (value: string) =>
    columnDef.filterSelectOptions
      ? ''
      : ` (${info.facetedUniqueValues.get(value)})`;

  const filterModeLabel = $derived(
    localization[
      `filter${
        currentFilterOption?.charAt(0)?.toUpperCase() +
        currentFilterOption?.slice(1)
      }` as keyof typeof localization
    ] as string,
  );

  const filterChipLabel = $derived(
    ['empty', 'notEmpty'].includes(currentFilterOption) ? filterModeLabel : '',
  );

  const filterPlaceholder = $derived(
    !isRangeFilter || isDateRange
      ? (textFieldProps.placeholder ??
          localization.filterByColumn?.replace(
            '{column}',
            String(columnDef.header),
          ))
      : rangeFilterIndex === 0
        ? localization.min
        : rangeFilterIndex === 1
          ? localization.max
          : '',
  );

  // In chips mode the filter editor's top line carries the mode picker.
  const showChangeModeButton = $derived(
    !!(
      options.columnFilterDisplayMode !== 'chips' &&
      options.enableColumnFilterModes &&
      columnDef.enableColumnFilterModes !== false &&
      !rangeFilterIndex &&
      (info.allowedColumnFilterOptions === undefined ||
        !!info.allowedColumnFilterOptions?.length)
    ),
  );

  let filterValue = $state<string | string[]>(
    untrack((): string | string[] => {
      const value = column.getFilterValue();
      return isMultiSelectFilter
        ? (value as string[]) || []
        : isDateRange
          ? toRangeValue(value)
          : isRangeFilter
            ? (value as [string, string])?.[rangeFilterIndex as number] || ''
            : isAutocompleteFilter
              ? typeof value === 'string'
                ? value
                : ''
              : ((value as string) ?? '');
    }),
  );
  // The option chosen from the autocomplete list; the typed text lives in
  // filterValue.
  let autocompleteValue = $state(
    untrack(() => {
      const value = column.getFilterValue();
      return isAutocompleteFilter && typeof value === 'string' ? value : '';
    }),
  );
  // The lists anchor to the whole input group so they span the filter cell.
  let groupEl = $state<HTMLElement | null>(null);
  let multiSelectSearch = $state('');
  let listOpen = $state(false);

  // The column filters and this column's value as this field last saw them:
  // its own writes are recorded, so only an outside write resets the field.
  let seenColumnFilters = untrack(() => columnFilters);
  let seenColumnFilterValue = untrack(() => column.getFilterValue());
  const markSeen = () => {
    seenColumnFilters = table.atoms.columnFilters.get();
    seenColumnFilterValue = column.getFilterValue();
  };

  const commitFilterValue = (newValue: FilterInputValue) => {
    if (isDateRange) {
      column.setFilterValue(
        toRangeValue(newValue).map((end) => end || undefined),
      );
    } else if (isRangeFilter) {
      column.setFilterValue((old: Array<FilterInputValue | undefined>) => {
        const next = Array.isArray(old) ? [...old] : ['', ''];
        next[rangeFilterIndex as number] = newValue ?? undefined;
        return next;
      });
    } else {
      column.setFilterValue(newValue ?? undefined);
    }
    markSeen();
  };

  // A pending value is dropped when the column filters or the column's chip
  // changed since the last key (stored view, Clear filters, Remove filter).
  const getCommitGuard = () => ({
    columnFilters: table.atoms.columnFilters.get(),
    hasChip: table.atoms.filterChips.get().columnIds.includes(column.id),
  });

  const isCommitGuardHeld = (guard: ReturnType<typeof getCommitGuard>) => {
    const now = getCommitGuard();
    return (
      isSameColumnFilters(now.columnFilters, guard.columnFilters) &&
      (now.hasChip || !guard.hasChip)
    );
  };

  const debouncedCommit = useST_DebouncedCallback(
    (newValue: FilterInputValue, guard: ReturnType<typeof getCommitGuard>) => {
      if (isCommitGuardHeld(guard)) commitFilterValue(newValue);
    },
    () => columnDef.filterDebounceMs ?? options.columnFilterDebounceMs ?? 500,
  );

  // Typed values wait for the debounce; picked values apply at once.
  const handleChange = (newValue: FilterInputValue) => {
    debouncedCommit.run(newValue, getCommitGuard());
  };

  const handlePick = (newValue: FilterInputValue) => {
    filterValue = (newValue ?? '') as string | string[];
    debouncedCommit.cancel();
    commitFilterValue(newValue);
  };

  // A date, datetime or time input holds a valid value after each typed
  // digit, so a typed value applies on Enter, blur or the popup's close only.
  // A component destroyed before that applies it.
  let typedDate: {
    guard: ReturnType<typeof getCommitGuard>;
    value: string | string[];
  } | null = null;

  onDestroy(() => {
    const typed = typedDate;
    if (typed && isCommitGuardHeld(typed.guard)) {
      commitFilterValue(typed.value || null);
    }
  });

  const commitTypedValue = () => {
    const typed = typedDate;
    if (typed) {
      typedDate = null;
      if (isCommitGuardHeld(typed.guard)) handlePick(typed.value || null);
    } else {
      debouncedCommit.flush();
    }
  };

  const filterInputKey = $derived(`${column.id}-${rangeFilterIndex ?? 0}`);

  const handleDateChange = (
    newValue: string | string[],
    source: DatePickerChangeSource,
  ) => {
    if (source === 'typed') {
      filterValue = newValue;
      typedDate = { guard: getCommitGuard(), value: newValue };
    } else {
      typedDate = null;
      handlePick(newValue || null);
    }
  };

  // The field shows the typed text; a number or date field filters by its
  // parsed value.
  const handleTextFieldInput = (
    event: Event & { currentTarget: HTMLInputElement },
  ) => {
    const input = event.currentTarget;
    filterValue = input.value;
    handleChange(
      textFieldProps.type === 'date'
        ? input.valueAsDate
        : textFieldProps.type === 'number'
          ? Number.isNaN(input.valueAsNumber)
            ? null
            : input.valueAsNumber
          : input.value,
    );
    textFieldProps.oninput?.(
      event as Event & { currentTarget: HTMLInputElement } & InputEvent,
    );
  };

  const handleAutocompleteChange = (newValue: string) => {
    autocompleteValue = newValue;
    if (!newValue) {
      handlePick('');
      return;
    }
    filterValue = optionLabel(newValue);
    debouncedCommit.cancel();
    commitFilterValue(newValue);
  };

  const handleClear = () => {
    debouncedCommit.cancel();
    typedDate = null;
    if (isMultiSelectFilter) {
      filterValue = [];
      column.setFilterValue([]);
    } else if (isRangeFilter) {
      filterValue = '';
      column.setFilterValue((old: [string | undefined, string | undefined]) => {
        const next = Array.isArray(old) ? [...old] : ['', ''];
        next[rangeFilterIndex as number] = undefined;
        return next;
      });
    } else if (isAutocompleteFilter) {
      handleAutocompleteChange('');
    } else {
      filterValue = '';
      column.setFilterValue(undefined);
    }
    markSeen();
  };

  const handleClearEmptyFilterChip = () => {
    debouncedCommit.cancel();
    typedDate = null;
    filterValue = '';
    column.setFilterValue(undefined);
    table.setColumnFilterFns((prev) => ({
      ...prev,
      [header.id]:
        info.allowedColumnFilterOptions?.[0] ??
        getDefaultColumnFilterFn(columnDef),
    }));
    markSeen();
  };

  // An outside write to the column filters drops the pending call and resets
  // the local value; the store is not written here.
  $effect.pre(() => {
    const filters = columnFilters;
    untrack(() => {
      if (isSameColumnFilters(filters, seenColumnFilters)) return;
      const columnFilterValue = column.getFilterValue();
      const changed =
        debouncedCommit.isPending() ||
        !isSameFilterValue(columnFilterValue, seenColumnFilterValue);
      seenColumnFilters = filters;
      seenColumnFilterValue = columnFilterValue;
      if (!changed) return;
      debouncedCommit.cancel();
      if (columnFilterValue === undefined) {
        autocompleteValue = '';
        filterValue = isMultiSelectFilter ? [] : '';
      } else if (isRangeFilter && rangeFilterIndex !== undefined) {
        filterValue =
          (columnFilterValue as [string, string])[rangeFilterIndex] ?? '';
      } else if (isDateRange) {
        filterValue = toRangeValue(columnFilterValue);
      } else {
        filterValue = Array.isArray(columnFilterValue)
          ? (columnFilterValue as string[])
          : String(columnFilterValue);
      }
    });
  });

  const hasFilterValue = $derived((filterValue?.length ?? 0) > 0);
  const multiSelectValues = $derived(
    Array.isArray(filterValue) ? filterValue : [],
  );

  // Range fields are narrow, so the clear button takes no room until there is
  // something to clear; the other fields reserve its width to avoid a layout
  // shift when the value appears.
  const showClearButton = $derived(
    !isDateFilter && !filterChipLabel && (!isRangeFilter || hasFilterValue),
  );

  const textFieldClassName = $derived(
    cn('text-ellipsis', filterChipLabel && 'w-0'),
  );

  const attachInput = (node: HTMLElement) => {
    const refs = table.refs.filterInputRefs.current;
    const key = filterInputKey;
    refs[key] = node as HTMLInputElement;
    return () => {
      if (refs[key] === node) delete refs[key];
    };
  };

  const commonTextFieldProps = $derived({
    'aria-label': filterPlaceholder,
    autocomplete: 'off',
    disabled: !!filterChipLabel,
    placeholder:
      filterChipLabel || isSelectFilter || isMultiSelectFilter
        ? undefined
        : filterPlaceholder,
    title: filterPlaceholder,
    ...textFieldProps,
    class: textFieldClassName,
    onblur: (event: FocusEvent & { currentTarget: HTMLInputElement }) => {
      commitTypedValue();
      textFieldProps.onblur?.(event);
    },
    onkeydown: (event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
      stopCellKeys(event);
      if (event.key === 'Enter') commitTypedValue();
      textFieldProps.onkeydown?.(event);
    },
  } as InputProps);

  // Option values offered by the autocomplete list, narrowed by the typed
  // text; a chosen option lists them all again.
  const autocompleteItems = $derived(
    isAutocompleteFilter
      ? createFilterOptions<DropdownOption>()(
          dropdownOptions?.map((option) => getValueAndLabel(option)) ?? [],
          {
            getOptionLabel: (option: DropdownOption) =>
              getValueAndLabel(option).label,
            inputValue:
              autocompleteValue && filterValue === optionLabel(autocompleteValue)
                ? ''
                : (filterValue as string),
          },
        ).map((option) => getValueAndLabel(option))
      : [],
  );

  const multiSelectItems = $derived(
    isMultiSelectFilter
      ? createFilterOptions<DropdownOption>()(
          dropdownOptions?.map((option) => getValueAndLabel(option)) ?? [],
          {
            getOptionLabel: (option: DropdownOption) =>
              getValueAndLabel(option).label,
            inputValue: multiSelectSearch,
          },
        ).map((option) => getValueAndLabel(option))
      : [],
  );

  // The keys stay out of the header cell's shortcuts; Escape goes on to close
  // the list or the popover the field sits in.
  const stopCellKeys = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') event.stopPropagation();
  };

  const stopKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLElement },
  ) => {
    stopCellKeys(event);
    textFieldProps.onkeydown?.(
      event as KeyboardEvent & { currentTarget: HTMLInputElement },
    );
  };

  // The picker mounts its end inputs in the box for a time range and in its
  // popup for a date range, so the box of a date range has none to focus.
  const attachDatePicker = (root: HTMLElement) => {
    const refs = table.refs.filterInputRefs.current;
    const columnId = column.id;
    const inputs = Array.from(root.querySelectorAll('input'));
    const keys = isDateRange
      ? [`${columnId}-0`, `${columnId}-1`]
      : [filterInputKey];
    keys.forEach((key, index) => {
      if (inputs[index]) refs[key] = inputs[index];
    });
    const hasTrigger = isDateRange && datePickerType !== 'time';
    if (hasTrigger) {
      setFilterRangeTrigger(table, columnId, root.querySelector('button'));
    }
    return () => {
      keys.forEach((key, index) => {
        if (refs[key] === inputs[index]) delete refs[key];
      });
      if (hasTrigger) setFilterRangeTrigger(table, columnId, null);
    };
  };

  const datePickerBoxProps = $derived({
    'aria-label': filterPlaceholder,
    ...Object.fromEntries(
      Object.entries(dateBoxProps).filter(
        ([key]) => key.startsWith('aria-') || key.startsWith('data-'),
      ),
    ),
    class: cn(
      nestedGroupClassName,
      '*:data-[align=inline-end]:py-0',
      isDateRange && rangePickerClassName,
      isDateRange && datePickerType === 'time' && timeRangeClassName,
      filterChipLabel && 'hidden',
    ),
    disabled: dateBoxProps.disabled ?? !!filterChipLabel,
    id: dateBoxProps.id ?? undefined,
    max: dateBoxProps.max == null ? undefined : String(dateBoxProps.max),
    min: dateBoxProps.min == null ? undefined : String(dateBoxProps.min),
    onfocusout: (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
      dateBoxProps.onblur?.(
        event as unknown as FocusEvent & { currentTarget: HTMLInputElement },
      );
    },
    onkeydown: (event: KeyboardEvent & { currentTarget: HTMLDivElement }) => {
      // An Escape on one of the box's buttons goes on to close the editor.
      if (
        event.key !== 'Escape' ||
        event.target instanceof HTMLInputElement
      ) {
        event.stopPropagation();
      }
      dateBoxProps.onkeydown?.(
        event as unknown as KeyboardEvent & { currentTarget: HTMLInputElement },
      );
    },
    step: dateBoxProps.step == null ? undefined : Number(dateBoxProps.step),
    style: dateBoxProps.style ?? undefined,
    title: filterPlaceholder,
  });
</script>

{#snippet clearButton()}
  <!-- The empty field's button is hidden, not disabled: the input group greys
       itself out around any disabled control. -->
  <!-- The select addon overlays the trigger so the trigger spans the whole
       group and the list (sized from the trigger) matches the field. The
       multi-select field carries its own chevron, so the empty clear slot
       takes no room there. -->
  <InputGroup.Addon
    align="inline-end"
    class={cn(
      isSelectFilter && 'absolute inset-y-0 inset-e-0',
      hasFilterValue
        ? 'visible'
        : isMultiSelectFilter
          ? 'hidden'
          : 'invisible',
    )}
  >
    <ST_Tooltip side="right" title={localization.clearFilter}>
      {#snippet children(tooltipProps)}
        <span {...tooltipProps}>
          <InputGroup.Button
            aria-label={localization.clearFilter}
            onclick={handleClear}
            size="icon-xs"
          >
            <icons.CloseIcon />
          </InputGroup.Button>
        </span>
      {/snippet}
    </ST_Tooltip>
  </InputGroup.Addon>
{/snippet}

{#snippet optionItems(items: { label: string; value: string }[])}
  {#each items as { label, value } (value)}
    <Select.Item {label} {value}>{label}{optionCount(value)}</Select.Item>
  {:else}
    <div class="py-2 text-center text-sm text-muted-foreground">
      {localization.noResultsFound}
    </div>
  {/each}
{/snippet}

{#if columnDef.Filter}
  <ST_Render
    value={columnDef.Filter({ column, header, rangeFilterIndex, table })}
  />
{:else}
  <!-- A date box holds its input, a clear button and the popup button; a date
       range box takes the width of the two boxes it replaced. The consumer's
       class sizes the whole box, so its controls stay inside. -->
  <div
    class={cn(
      'relative inline-flex w-full min-w-0 flex-col align-top',
      isDateRange
        ? 'min-w-72'
        : isDateFilter
          ? 'min-w-35'
          : isMultiSelectFilter
            ? 'min-w-30'
            : isRangeFilter
              ? 'min-w-18'
              : !filterChipLabel
                ? 'min-w-24'
                : 'min-w-auto',
      isDateFilter ? dateBoxProps.class : textFieldProps.class,
    )}
  >
    <!-- Chips wrap onto new lines, so the group may grow past its fixed height. -->
    <InputGroup.Root
      bind:ref={groupEl}
      class={cn(
        'h-8 text-sm *:data-[align=inline-end]:py-0 *:data-[align=inline-start]:py-0',
        isMultiSelectFilter && 'h-auto min-h-8',
      )}
    >
      {#if showChangeModeButton}
        <InputGroup.Addon align="inline-start">
          <ST_FilterOptionMenu
            {header}
            setFilterValue={(next) => (filterValue = next)}
          >
            {#snippet trigger(triggerProps)}
              <ST_Tooltip title={localization.changeFilterMode}>
                {#snippet children(tooltipProps)}
                  <span {...tooltipProps}>
                    <InputGroup.Button
                      aria-label={localization.changeFilterMode}
                      {...triggerProps}
                      size="icon-xs"
                    >
                      <icons.FilterListIcon />
                    </InputGroup.Button>
                  </span>
                {/snippet}
              </ST_Tooltip>
            {/snippet}
          </ST_FilterOptionMenu>
          {#if filterChipLabel}
            <Badge variant="secondary">
              {filterChipLabel}
              <button
                aria-label={localization.clearFilter}
                onclick={handleClearEmptyFilterChip}
                type="button"
              >
                <icons.CancelIcon class="size-3" />
              </button>
            </Badge>
          {/if}
        </InputGroup.Addon>
      {/if}
      {#if isDateFilter}
        <DatePicker
          {...datePickerBoxProps}
          {@attach attachDatePicker}
          labels={{ from: localization.min, to: localization.max }}
          onChange={handleDateChange}
          onCommit={commitTypedValue}
          onOpenChange={(open) => {
            if (!open) commitTypedValue();
          }}
          range={isDateRange}
          type={datePickerType}
          value={isDateRange
            ? toRangeValue(filterValue)
            : (filterValue as string) || ''}
        />
      {:else if isAutocompleteFilter}
        <!-- The input is the filter text field: typing filters after the
             debounce, choosing an option sets the filter to its value. -->
        <Combobox.Root
          allowDeselect={false}
          inputValue={typeof filterValue === 'string' ? filterValue : ''}
          items={autocompleteItems}
          bind:open={listOpen}
          type="single"
          bind:value={() => autocompleteValue, handleAutocompleteChange}
        >
          <Combobox.Input
            type="text"
            {...commonTextFieldProps as Record<string, unknown>}
            {...autocompleteProps as Record<string, unknown>}
            {@attach attachInput}
            class={cn(
              nestedGroupClassName,
              textFieldClassName,
              autocompleteProps.class,
            )}
            onclick={(event) => {
              event.stopPropagation();
              listOpen = true;
            }}
            oninput={(event) => {
              filterValue = event.currentTarget.value;
              handleChange(filterValue);
            }}
          >
            {#snippet child({ props })}
              <!-- The field owns the text: a cleared filter empties it. -->
              <InputGroup.Input
                {...props}
                value={typeof filterValue === 'string' ? filterValue : ''}
              />
            {/snippet}
          </Combobox.Input>
          <Select.Content class={listClassName} customAnchor={groupEl}>
            {@render optionItems(autocompleteItems)}
          </Select.Content>
        </Combobox.Root>
        {#if hasFilterValue && !filterChipLabel}
          {@render clearButton()}
        {/if}
      {:else if isSelectFilter}
        <Select.Root
          disabled={!!filterChipLabel || !!textFieldProps.disabled}
          type="single"
          bind:value={
            () => (typeof filterValue === 'string' ? filterValue : ''),
            handlePick
          }
        >
          <!-- The end padding keeps the chevron clear of the overlaid clear button. -->
          <Select.Trigger
            aria-label={filterPlaceholder}
            class={cn(
              'w-full flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent',
              hasFilterValue && 'ltr:pr-9 rtl:pl-9',
            )}
            onclick={(event: MouseEvent) => event.stopPropagation()}
            onkeydown={stopKeyDown}
            title={filterPlaceholder}
          >
            <span
              class={cn(
                'line-clamp-1',
                !hasFilterValue && 'text-muted-foreground',
              )}
              data-slot="select-value"
            >
              {hasFilterValue
                ? optionLabel(filterValue as string)
                : filterPlaceholder}
            </span>
          </Select.Trigger>
          <Select.Content>
            {#if textFieldProps.children}
              {@render textFieldProps.children()}
            {:else}
              {@render optionItems(
                dropdownOptions?.map((option) => getValueAndLabel(option)) ??
                  [],
              )}
            {/if}
          </Select.Content>
        </Select.Root>
      {:else if isMultiSelectFilter}
        <Combobox.Root
          disabled={!!filterChipLabel || !!textFieldProps.disabled}
          inputValue={multiSelectSearch}
          onOpenChangeComplete={(open) => {
            if (!open) multiSelectSearch = '';
          }}
          bind:open={listOpen}
          type="multiple"
          bind:value={() => multiSelectValues, handlePick}
        >
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the click is only kept from the header cell; the input and the trigger take the keys) -->
          <div
            class={cn(nestedGroupClassName, 'flex flex-nowrap px-1.5 py-0.5')}
            onclick={(event) => event.stopPropagation()}
          >
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {#each multiSelectValues as value (value)}
                <Badge class="h-5 text-xs" variant="secondary">
                  {optionLabel(value)}
                  <button
                    aria-label={`${localization.clearFilter}: ${optionLabel(value)}`}
                    onclick={() =>
                      handlePick(
                        multiSelectValues.filter((item) => item !== value),
                      )}
                    type="button"
                  >
                    <icons.CloseIcon class="size-3" />
                  </button>
                </Badge>
              {/each}
              <Combobox.Input
                aria-label={filterPlaceholder}
                {@attach attachInput}
                class="min-w-4 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                onclick={() => (listOpen = true)}
                oninput={(event) =>
                  (multiSelectSearch = event.currentTarget.value)}
                onkeydown={stopKeyDown}
                placeholder={multiSelectValues.length ? '' : filterPlaceholder}
                title={filterPlaceholder}
              >
                {#snippet child({ props })}
                  <input {...props} value={multiSelectSearch} />
                {/snippet}
              </Combobox.Input>
            </div>
            <Combobox.Trigger
              aria-label={filterPlaceholder}
              class="ms-auto shrink-0 self-center text-muted-foreground"
            >
              <icons.ExpandMoreIcon class="size-4" />
            </Combobox.Trigger>
          </div>
          <Select.Content class={listClassName} customAnchor={groupEl}>
            {#if textFieldProps.children}
              {@render textFieldProps.children()}
            {:else}
              {@render optionItems(multiSelectItems)}
            {/if}
          </Select.Content>
        </Combobox.Root>
      {:else}
        <InputGroup.Input
          {...isNumberColumn(column, table)
            ? { inputmode: 'decimal', type: 'number' }
            : {}}
          {...commonTextFieldProps as Record<string, unknown>}
          {@attach attachInput}
          onclick={(event: MouseEvent) => event.stopPropagation()}
          oninput={handleTextFieldInput}
          value={filterValue ?? ''}
        />
      {/if}
      {#if showClearButton && !isAutocompleteFilter}
        {@render clearButton()}
      {/if}
    </InputGroup.Root>
    <!-- A range field's caption spans the whole range group, in
         ST_FilterRangeFields. -->
    {#if showChangeModeButton && rangeFilterIndex === undefined && !isDateRange}
      <span
        class="mt-1.5 block text-xs leading-[0.8rem] whitespace-nowrap text-muted-foreground"
      >
        {localization.filterMode.replace('{filterType}', filterModeLabel)}
      </span>
    {/if}
  </div>
{/if}
