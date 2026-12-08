<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    table,
    ...rest
  }: ButtonProps & { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const localization = $derived(options.localization);

  const iconButtonProps = $derived({
    ...parseFromValuesOrFunc(options.stExpandAllButtonProps, { table }),
    ...rest,
  } as ButtonProps & { children?: Snippet });

  const density = $derived(table.atoms.density.get());
  const isAllRowsExpanded = $derived(table.getIsAllRowsExpanded());
</script>

<ST_Tooltip
  title={iconButtonProps.title ??
    (isAllRowsExpanded ? localization.collapseAll : localization.expandAll)}
>
  {#snippet children(tooltipProps)}
    <span {...tooltipProps}>
      <Button
        aria-label={localization.expandAll}
        disabled={table.atoms.isLoading.get() ||
          (!options.renderDetailPanel && !table.getCanSomeRowsExpand())}
        onclick={() =>
          table.toggleAllRowsExpanded(!table.getIsAllRowsExpanded())}
        size="icon"
        type="button"
        variant="ghost"
        {...iconButtonProps}
        class={cn(
          density === 'compact' ? 'size-7' : '-mt-1',
          iconButtonProps.class,
        )}
        title={undefined}
      >
        {#if iconButtonProps.children}
          {@render iconButtonProps.children()}
        {:else}
          <options.icons.KeyboardDoubleArrowDownIcon
            class={cn(
              'transition-transform duration-150',
              isAllRowsExpanded
                ? '-rotate-180'
                : table.getIsSomeRowsExpanded()
                  ? '-rotate-90'
                  : 'rotate-0',
            )}
          />
        {/if}
      </Button>
    </span>
  {/snippet}
</ST_Tooltip>
