<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    row,
    staticRowIndex,
  }: {
    row: ST_Row<TData>;
    staticRowIndex?: number;
  } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);
  const localization = $derived(options.localization);

  const iconButtonProps = $derived(
    parseFromValuesOrFunc(options.stExpandButtonProps, {
      row,
      staticRowIndex,
      table,
    }) as (ButtonProps & { children?: Snippet }) | undefined,
  );

  const canExpand = $derived(row.getCanExpand());
  const detailPanel = $derived(!!options.renderDetailPanel?.({ row, table }));
  const isExpanded = $derived(row.getIsExpanded());
  const isLast = $derived(options.positionExpandColumn === 'last');

  const handleToggleExpand = (event: MouseEvent) => {
    event.stopPropagation();
    row.toggleExpanded();
    (iconButtonProps?.onclick as ((e: MouseEvent) => void) | undefined)?.(
      event,
    );
  };

  const buttonProps = $derived({
    'aria-label': localization.expand,
    disabled: !canExpand && !detailPanel,
    size: 'icon',
    type: 'button',
    variant: 'ghost',
    ...iconButtonProps,
    class: cn(
      table.atoms.density.get() === 'compact' && 'size-7',
      iconButtonProps?.class,
    ),
    onclick: handleToggleExpand,
    style: [
      `margin-${isLast ? 'right' : 'left'}: ${row.depth * 16}px`,
      iconButtonProps?.style,
    ]
      .filter(Boolean)
      .join('; '),
    title: undefined,
  } as ButtonProps);
</script>

<ST_Tooltip
  disableHoverListener={!canExpand && !detailPanel}
  title={iconButtonProps?.title ??
    (isExpanded ? localization.collapse : localization.expand)}
>
  {#snippet children(tooltipProps)}
    <span {...tooltipProps}>
      <Button {...buttonProps}>
        {#if iconButtonProps?.children}
          {@render iconButtonProps.children()}
        {:else}
          <options.icons.ExpandMoreIcon
            class={cn(
              'transition-transform duration-150',
              !canExpand && !options.renderDetailPanel
                ? isLast
                  ? 'rotate-90'
                  : '-rotate-90'
                : isExpanded
                  ? '-rotate-180'
                  : 'rotate-0',
            )}
          />
        {/if}
      </Button>
    </span>
  {/snippet}
</ST_Tooltip>
