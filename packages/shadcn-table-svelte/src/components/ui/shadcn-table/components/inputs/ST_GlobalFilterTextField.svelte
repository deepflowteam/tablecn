<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import * as InputGroup from '@/components/ui/input-group';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type InputProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';
  import ST_TooltipButton from '@/components/ui/shadcn-table/components/buttons/ST_TooltipButton.svelte';
  import ST_FilterOptionMenu from '@/components/ui/shadcn-table/components/menus/ST_FilterOptionMenu.svelte';

  let {
    table,
    ...rest
  }: InputProps & { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const localization = $derived(options.localization);
  const globalFilter = $derived(table.atoms.globalFilter.get());
  const showGlobalFilter = $derived(table.atoms.showGlobalFilter.get());
  const textFieldProps = $derived({
    ...parseFromValuesOrFunc(options.stSearchTextFieldProps, { table }),
    ...rest,
  } as InputProps);

  let searchValue = $state('');
  let pending: string | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timeout);
    pending = undefined;
  };
  const flush = () => {
    if (pending === undefined) return;
    const value = pending;
    cancel();
    table.setGlobalFilter(value || undefined);
  };
  // The value is read from the event: this handler can run before the binding
  // writes `searchValue`.
  const handleInput = (event: Event & { currentTarget: HTMLInputElement }) => {
    clearTimeout(timeout);
    pending = event.currentTarget.value;
    timeout = setTimeout(flush, options.globalFilterDebounceMs ?? 500);
  };
  const handleClear = () => {
    cancel();
    searchValue = '';
    table.setGlobalFilter(undefined);
  };

  // An outside change to the global filter resets the search value, unless
  // typed text still waits for its debounced write.
  $effect(() => {
    const next = String(globalFilter ?? '');
    untrack(() => {
      if (pending === undefined) searchValue = next;
    });
  });

  // The field focuses its input when it opens and hands focus back to the
  // element that opened it when Escape closes it. Closing the field drops the
  // typed text and its pending debounced write.
  let returnFocus: HTMLElement | null = null;
  let wasShown = untrack(() => showGlobalFilter);
  $effect(() => {
    const shown = showGlobalFilter;
    untrack(() => {
      if (shown && !wasShown) {
        returnFocus =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        table.refs.searchInputRef.current?.focus({ preventScroll: true });
      }
      if (!shown && wasShown) {
        cancel();
        searchValue = '';
      }
      wasShown = shown;
    });
  });

  $effect(() => () => clearTimeout(timeout));

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ) => {
    textFieldProps.onkeydown?.(event);
    if (event.key === 'Enter') {
      flush();
      return;
    }
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    // Escape clears a value first, then closes the empty field; the layout
    // does not read it as leaving full screen.
    event.stopPropagation();
    if (searchValue) {
      handleClear();
      return;
    }
    table.setShowGlobalFilter(false);
    returnFocus?.focus();
  };
</script>

<div
  class="-m-0.75 box-content w-(--st-search-width) overflow-hidden p-0.75 transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] [--st-search-width:14rem] data-[state=closed]:w-12 data-[state=closed]:opacity-0 motion-reduce:transition-none"
  data-slot="st-global-filter"
  data-state={showGlobalFilter ? 'open' : 'closed'}
  inert={!showGlobalFilter}
>
  <InputGroup.Root
    class="focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
  >
    <InputGroup.Addon align="inline-start">
      {#if options.enableGlobalFilterModes}
        <ST_FilterOptionMenu onSelect={handleClear}>
          {#snippet trigger(triggerProps)}
            <ST_TooltipButton
              aria-label={localization.changeSearchMode}
              {...triggerProps}
              class="size-7 p-0 shadow-none"
              tooltip={localization.changeSearchMode}
              variant="ghost"
            >
              <options.icons.SearchIcon />
            </ST_TooltipButton>
          {/snippet}
        </ST_FilterOptionMenu>
      {:else}
        <options.icons.SearchIcon />
      {/if}
    </InputGroup.Addon>
    <InputGroup.Input
      aria-label={localization.search}
      autocomplete="off"
      placeholder={localization.search}
      {...textFieldProps as Record<string, unknown>}
      {@attach attachRef(table.refs.searchInputRef)}
      bind:value={searchValue}
      onblur={(event) => {
        flush();
        textFieldProps.onblur?.(event);
      }}
      oninput={handleInput}
      onkeydown={handleKeyDown}
    />
    {#if options.showClearSearchButton}
      <InputGroup.Addon align="inline-end">
        <ST_Tooltip title={localization.clearSearch}>
          {#snippet children(tooltipProps)}
            <span {...tooltipProps}>
              <InputGroup.Button
                aria-label={localization.clearSearch}
                disabled={!searchValue.length}
                onclick={handleClear}
                size="icon-sm"
              >
                <options.icons.CloseIcon />
              </InputGroup.Button>
            </span>
          {/snippet}
        </ST_Tooltip>
      </InputGroup.Addon>
    {/if}
  </InputGroup.Root>
</div>
