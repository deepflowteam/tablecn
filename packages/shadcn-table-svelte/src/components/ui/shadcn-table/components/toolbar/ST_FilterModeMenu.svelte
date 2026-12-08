<script lang="ts" generics="TData extends ST_RowData">
  import { Button } from '@/components/ui/button';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import {
    type ST_Column,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterFnName } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import {
    getFilterModeOptions,
    setFilterMode,
  } from '@/components/ui/shadcn-table/shared/utils/filterSummary.utils';

  /** The filter mode picker on the top line of `ST_FilterEditor`. */
  let { column }: { column: ST_Column<TData> } = $props();

  const table = $derived(column.table);
  const modeOptions = $derived(getFilterModeOptions(column));
  const current = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return getColumnFilterFnName(column.columnDef);
  });
  let open = $state(false);

  const currentLabel = $derived(
    modeOptions.find((option) => option.option === current)?.label,
  );
</script>

<DropdownMenu.Root bind:open>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button
        aria-label={table.options.localization.changeFilterMode}
        {...props}
        class="gap-0.5 px-1.5 font-normal"
        size="xs"
        type="button"
        variant="ghost"
      >
        {(currentLabel ?? current).toLowerCase()}
        <table.options.icons.ExpandMoreIcon />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="start" class="w-max">
    <DropdownMenu.RadioGroup
      onValueChange={(mode) => {
        setFilterMode(column, mode);
        open = false;
      }}
      value={current}
    >
      {#each modeOptions as option (option.option)}
        <DropdownMenu.RadioItem value={option.option}>
          <span class="w-4 text-center text-muted-foreground">
            {option.symbol}
          </span>
          {option.label}
        </DropdownMenu.RadioItem>
      {/each}
    </DropdownMenu.RadioGroup>
  </DropdownMenu.Content>
</DropdownMenu.Root>
