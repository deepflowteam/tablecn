<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import * as Select from '@/components/ui/select';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  let { table }: { table: ST_TableInstance<TData> } = $props();

  const pageSizes = [5, 10, 15, 20, 25, 30, 50, 100];
  const localization = $derived(table.options.localization);
  const icons = $derived(table.options.icons);
  const pagination = $derived(table.atoms.pagination.get());
  const rowCount = $derived(
    table.options.rowCount ?? table.getPrePaginatedRowModel().rows.length,
  );
  const firstRow = $derived(
    rowCount === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1,
  );
  const lastRow = $derived(
    Math.min((pagination.pageIndex + 1) * pagination.pageSize, rowCount),
  );
  const pageCount = $derived(Math.max(1, Math.ceil(rowCount / pagination.pageSize)));
  const canPrevious = $derived(pagination.pageIndex > 0);
  const canNext = $derived(pagination.pageIndex < pageCount - 1);
</script>

<div class="flex flex-wrap items-center justify-end gap-4 px-2 py-2 text-sm">
  <div class="flex items-center gap-2">
    <span id="{table.options.id}-rows-per-page">{localization.rowsPerPage}</span>
    <Select.Root
      onValueChange={(value) => table.setPageSize(Number(value))}
      type="single"
      value={String(pagination.pageSize)}
    >
      <Select.Trigger
        aria-labelledby="{table.options.id}-rows-per-page"
        class="h-8 w-20"
        size="sm"
      >
        {pagination.pageSize}
      </Select.Trigger>
      <Select.Content>
        {#each pageSizes as size (size)}
          <Select.Item label={String(size)} value={String(size)} />
        {/each}
      </Select.Content>
    </Select.Root>
  </div>
  <span aria-live="polite" data-slot="st-pagination-range">
    {firstRow}-{lastRow} {localization.of} {rowCount}
  </span>
  <div class="flex items-center gap-1">
    <Button
      aria-label={localization.goToFirstPage}
      disabled={!canPrevious}
      onclick={() => table.setPageIndex(0)}
      size="icon-sm"
      variant="ghost"
    >
      <icons.FirstPageIcon />
    </Button>
    <Button
      aria-label={localization.goToPreviousPage}
      disabled={!canPrevious}
      onclick={() => table.setPageIndex(pagination.pageIndex - 1)}
      size="icon-sm"
      variant="ghost"
    >
      <icons.ChevronLeftIcon />
    </Button>
    <Button
      aria-label={localization.goToNextPage}
      disabled={!canNext}
      onclick={() => table.setPageIndex(pagination.pageIndex + 1)}
      size="icon-sm"
      variant="ghost"
    >
      <icons.ChevronRightIcon />
    </Button>
    <Button
      aria-label={localization.goToLastPage}
      disabled={!canNext}
      onclick={() => table.setPageIndex(pageCount - 1)}
      size="icon-sm"
      variant="ghost"
    >
      <icons.LastPageIcon />
    </Button>
  </div>
</div>
