<script lang="ts" generics="TData extends ST_RowData">
  import { type Component, type Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { Button } from '@/components/ui/button';
  import { Label } from '@/components/ui/label';
  import * as NativeSelect from '@/components/ui/native-select';
  import * as Pagination from '@/components/ui/pagination';
  import * as Select from '@/components/ui/select';
  import { cn } from '@/lib/utils';
  import {
    type SelectProps,
    type ST_IconProps,
    type ST_PaginationProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import {
    getPaginationItems,
    getST_ShownRowRange,
    type ST_UsePaginationItem,
  } from '@/components/ui/shadcn-table/shared/utils/pagination.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  type RowsPerPageOption = { label: string; value: number } | number;

  const defaultRowsPerPage = [5, 10, 15, 20, 25, 30, 50, 100];

  let {
    position = 'bottom',
    table,
    ...rest
  }: Partial<
    ST_PaginationProps & {
      SelectProps?: Partial<SelectProps>;
      rowsPerPageOptions?: RowsPerPageOption[];
      showRowsPerPage?: boolean;
    }
  > & {
    position?: 'bottom' | 'top';
    table: ST_TableInstance<TData>;
  } = $props();

  const isMobile = new MediaQuery('(max-width: 720px)');

  const options = $derived(table.options);
  const localization = $derived(options.localization);
  const icons = $derived(options.icons);

  const paginationProps = $derived.by(() => {
    const {
      SelectProps: selectProps = {},
      boundaryCount,
      disabled = false,
      hideNextButton,
      hidePrevButton,
      rowsPerPageOptions = defaultRowsPerPage,
      showFirstButton,
      showLastButton,
      showRowsPerPage = true,
      siblingCount,
      ...navProps
    } = {
      ...parseFromValuesOrFunc(options.stPaginationProps, { table }),
      ...rest,
    } as typeof rest;
    const {
      children: selectChildren,
      native = isMobile.current,
      ...selectTriggerProps
    } = selectProps as Partial<SelectProps> & { children?: Snippet };
    return {
      boundaryCount,
      disabled,
      hideNextButton,
      hidePrevButton,
      native,
      navProps,
      rowsPerPageOptions: rowsPerPageOptions.map((option) =>
        typeof option === 'number'
          ? { label: `${option}`, value: option }
          : option,
      ),
      selectChildren,
      selectTriggerProps,
      showFirstButton,
      showLastButton,
      showRowsPerPage,
      siblingCount,
    };
  });

  const pagination = $derived(table.atoms.pagination.get());
  const pageIndex = $derived(pagination.pageIndex ?? 0);
  const pageSize = $derived(pagination.pageSize ?? 10);
  const totalRowCount = $derived(table.getRowCount());
  const numberOfPages = $derived(table.getPageCount());
  const showFirstPageButton = $derived(
    paginationProps.showFirstButton ?? numberOfPages > 2,
  );
  const showLastPageButton = $derived(
    paginationProps.showLastButton ?? numberOfPages > 2,
  );
  const disableBack = $derived(pageIndex <= 0 || paginationProps.disabled);
  const disableNext = $derived(
    Math.min(pageIndex * pageSize + pageSize, totalRowCount) >= totalRowCount ||
      paginationProps.disabled,
  );

  const format = (value: number) => value.toLocaleString(localization.language);
  const rangeText = $derived.by(() => {
    const { firstRowIndex, lastRowIndex } = getST_ShownRowRange(table, {
      pageIndex,
      pageSize,
      totalRowCount,
    });
    return `${lastRowIndex === 0 ? 0 : format(firstRowIndex + 1)}-${format(
      lastRowIndex,
    )} ${localization.of} ${format(totalRowCount)}`;
  });

  const navItems = $derived<
    Partial<
      Record<
        ST_UsePaginationItem['type'],
        { Icon: Component<ST_IconProps>; label: string }
      >
    >
  >({
    first: { Icon: icons.FirstPageIcon, label: localization.goToFirstPage },
    last: { Icon: icons.LastPageIcon, label: localization.goToLastPage },
    next: { Icon: icons.ChevronRightIcon, label: localization.goToNextPage },
    previous: {
      Icon: icons.ChevronLeftIcon,
      label: localization.goToPreviousPage,
    },
  });

  const pageItems = $derived(
    getPaginationItems({
      boundaryCount: paginationProps.boundaryCount,
      count: numberOfPages,
      disabled: paginationProps.disabled,
      hideNextButton: paginationProps.hideNextButton,
      hidePrevButton: paginationProps.hidePrevButton,
      page: pageIndex + 1,
      showFirstButton: showFirstPageButton,
      showLastButton: showLastPageButton,
      siblingCount: paginationProps.siblingCount,
    }),
  );

  const selectId = $derived(`st-rows-per-page-${options.id}`);
</script>

{#snippet rangeLabel()}
  <span
    class="mx-1 min-w-[8ch] text-center text-sm"
    data-slot="st-pagination-range">{rangeText}</span
  >
{/snippet}

{#snippet compactButton(
  label: string,
  Icon: Component<ST_IconProps>,
  disabled: boolean,
  onclick: () => void,
)}
  <ST_Tooltip title={label}>
    {#snippet children(tooltipProps)}
      <span {...tooltipProps}>
        <Button
          aria-label={label}
          {disabled}
          {onclick}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Icon class="rtl:rotate-180" />
        </Button>
      </span>
    {/snippet}
  </ST_Tooltip>
{/snippet}

<div
  class={cn(
    'relative z-2 flex flex-wrap items-center justify-center gap-2 justify-self-end px-2 py-3 md:justify-between',
    position === 'top' && options.enableToolbarInternalActions && 'mt-12',
    paginationProps.navProps.class,
  )}
>
  {#if paginationProps.showRowsPerPage}
    <div class="flex items-center gap-2">
      <Label for={selectId}>{localization.rowsPerPage}</Label>
      {#if paginationProps.native}
        <NativeSelect.Root
          aria-label={localization.rowsPerPage}
          disabled={paginationProps.disabled}
          id={selectId}
          onchange={(event) => table.setPageSize(+event.currentTarget.value)}
          value={pageSize}
          {...paginationProps.selectTriggerProps as Record<string, unknown>}
        >
          {#if paginationProps.selectChildren}
            {@render paginationProps.selectChildren()}
          {:else}
            {#each paginationProps.rowsPerPageOptions as option (option.value)}
              <NativeSelect.Option value={option.value}>
                {option.label}
              </NativeSelect.Option>
            {/each}
          {/if}
        </NativeSelect.Root>
      {:else}
        <Select.Root
          disabled={paginationProps.disabled}
          onValueChange={(value) => table.setPageSize(+value)}
          type="single"
          value={String(pageSize)}
        >
          <Select.Trigger
            aria-label={localization.rowsPerPage}
            id={selectId}
            size="sm"
            {...paginationProps.selectTriggerProps as Record<string, unknown>}
          >
            {paginationProps.rowsPerPageOptions.find(
              (option) => option.value === pageSize,
            )?.label ?? pageSize}
          </Select.Trigger>
          <Select.Content>
            {#if paginationProps.selectChildren}
              {@render paginationProps.selectChildren()}
            {:else}
              {#each paginationProps.rowsPerPageOptions as option (option.value)}
                <Select.Item label={option.label} value={String(option.value)} />
              {/each}
            {/if}
          </Select.Content>
        </Select.Root>
      {/if}
    </div>
  {/if}
  {#if options.paginationDisplayMode === 'pages'}
    {@render rangeLabel()}
    <!-- Buttons, not the part's links and previous/next: those hardcode
         English text and lucide icons, and an href-less <a> is not
         keyboard-operable. -->
    <Pagination.Root
      {...paginationProps.navProps as Record<string, unknown>}
      class="mx-0 w-auto"
      count={totalRowCount}
      page={pageIndex + 1}
      perPage={pageSize}
    >
      <Pagination.Content>
        {#each pageItems as item, index (index)}
          <Pagination.Item>
            {#if item.page === null}
              <Pagination.Ellipsis />
            {:else}
              {@const nav = navItems[item.type]}
              {@const itemPage = item.page}
              <Button
                aria-current={item.selected ? 'page' : undefined}
                aria-label={nav
                  ? nav.label
                  : `${item.selected ? '' : 'Go to '}page ${itemPage}`}
                disabled={item.disabled}
                onclick={() => table.setPageIndex(itemPage - 1)}
                size="icon-sm"
                type="button"
                variant={item.selected ? 'outline' : 'ghost'}
              >
                {#if nav}
                  <nav.Icon class="rtl:rotate-180" />
                {:else}
                  {format(itemPage)}
                {/if}
              </Button>
            {/if}
          </Pagination.Item>
        {/each}
      </Pagination.Content>
    </Pagination.Root>
  {:else if options.paginationDisplayMode === 'compact'}
    {@render rangeLabel()}
    <div>
      {#if showFirstPageButton}
        {@render compactButton(
          localization.goToFirstPage,
          icons.FirstPageIcon,
          disableBack,
          () => table.firstPage(),
        )}
      {/if}
      {@render compactButton(
        localization.goToPreviousPage,
        icons.ChevronLeftIcon,
        disableBack,
        () => table.previousPage(),
      )}
      {@render compactButton(
        localization.goToNextPage,
        icons.ChevronRightIcon,
        disableNext,
        () => table.nextPage(),
      )}
      {#if showLastPageButton}
        {@render compactButton(
          localization.goToLastPage,
          icons.LastPageIcon,
          disableNext,
          () => table.lastPage(),
        )}
      {/if}
    </div>
  {/if}
</div>
