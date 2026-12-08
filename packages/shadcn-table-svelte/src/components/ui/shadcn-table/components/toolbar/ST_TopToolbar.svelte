<script lang="ts" generics="TData extends ST_RowData">
  import { MediaQuery } from 'svelte/reactivity';
  import { Separator } from '@/components/ui/separator';
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_GlobalFilterTextField from '@/components/ui/shadcn-table/components/inputs/ST_GlobalFilterTextField.svelte';
  import ST_FilterChips from '@/components/ui/shadcn-table/components/toolbar/ST_FilterChips.svelte';
  import ST_LinearProgressBar from '@/components/ui/shadcn-table/components/toolbar/ST_LinearProgressBar.svelte';
  import ST_SortPopover from '@/components/ui/shadcn-table/components/toolbar/ST_SortPopover.svelte';
  import ST_TablePagination from '@/components/ui/shadcn-table/components/toolbar/ST_TablePagination.svelte';
  import ST_ToolbarAlertBanner from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarAlertBanner.svelte';
  import ST_ToolbarDropZone from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarDropZone.svelte';
  import ST_ToolbarInternalButtons from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarInternalButtons.svelte';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const isMobile = new MediaQuery('max-width: 720px', false);
  const isTablet = new MediaQuery('max-width: 1024px', false);

  const toolbarProps = $derived(
    parseFromValuesOrFunc(options.stTopToolbarProps, { table }),
  );
  const hasChips = $derived(
    !!options.enableFilters &&
      !!options.enableColumnFilters &&
      options.columnFilterDisplayMode === 'chips',
  );
  const hasSortChip = $derived(
    !!options.enableSorting && options.enableSortPopover === true,
  );
  const hasFilterChips = $derived(
    table.atoms.filterChips.get().columnIds.length > 0 ||
      table.atoms.columnFilters.get().length > 0,
  );
  const showSortChip = $derived(
    hasSortChip && table.atoms.sorting.get().length > 0,
  );
  const stackAlertBanner = $derived(
    isMobile.current ||
      !!options.renderTopToolbarCustomActions ||
      showSortChip ||
      (hasChips && hasFilterChips) ||
      (table.atoms.showGlobalFilter.get() && isTablet.current),
  );
  const globalFilterRight = $derived(
    options.enableGlobalFilter && options.positionGlobalFilter === 'right',
  );
</script>

<div
  {...toolbarProps}
  {@attach attachRef(table.refs.topToolbarRef)}
  class={cn(
    'relative z-1 grid min-h-14 flex-wrap-reverse items-start overflow-hidden bg-background transition-all duration-150 ease-in-out',
    toolbarProps?.class,
  )}
  data-slot="st-top-toolbar"
>
  {#if options.positionToolbarAlertBanner === 'top'}
    <ST_ToolbarAlertBanner {stackAlertBanner} {table} />
  {/if}
  {#if ['both', 'top'].includes(options.positionToolbarDropZone ?? '')}
    <ST_ToolbarDropZone {table} />
  {/if}
  <div
    class={cn(
      'top-0 inset-e-0 box-border flex w-full items-start justify-between gap-2 p-2',
      stackAlertBanner ? 'relative' : 'absolute',
    )}
  >
    <div class="flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-1.5 py-1">
      {#if options.enableGlobalFilter && options.positionGlobalFilter === 'left'}
        <ST_GlobalFilterTextField {table} />
      {/if}
      {#if hasSortChip}
        <ST_SortPopover {table} variant="chip" />
      {/if}
      {#if showSortChip && hasChips && hasFilterChips}
        <Separator class="h-4! self-center!" orientation="vertical" />
      {/if}
      {#if hasChips}
        <ST_FilterChips {table} />
      {/if}
      {#if options.renderTopToolbarCustomActions}
        <ST_Render value={options.renderTopToolbarCustomActions({ table })} />
      {/if}
    </div>
    {#if options.enableToolbarInternalActions}
      <div
        class="flex shrink-0 flex-wrap-reverse items-center justify-end gap-2"
      >
        {#if globalFilterRight}
          <ST_GlobalFilterTextField {table} />
        {/if}
        <ST_ToolbarInternalButtons {table} />
      </div>
    {:else if globalFilterRight}
      <ST_GlobalFilterTextField {table} />
    {/if}
  </div>
  {#if options.enablePagination && ['both', 'top'].includes(options.positionPagination ?? '')}
    <ST_TablePagination position="top" {table} />
  {/if}
  <ST_LinearProgressBar isTopToolbar {table} />
</div>
