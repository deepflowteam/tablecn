<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { ST_COLUMN_ACTIONS_ATTR } from '@/components/ui/shadcn-table/shared/utils/drag.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_ColumnActionMenu from '@/components/ui/shadcn-table/components/menus/ST_ColumnActionMenu.svelte';

  /** The header's chevron: the trigger of the column menu. */
  let {
    header,
    onOpenChange,
    open = $bindable(false),
    ...rest
  }: ButtonProps & {
    header: ST_Header<TData>;
    /** Called when the column menu opens or closes; pairs with `open`. */
    onOpenChange?: (open: boolean) => void;
    /** Whether the column menu is open. */
    open?: boolean;
  } = $props();

  const table = $derived(header.table);
  const column = $derived(header.column);

  const iconButtonProps = $derived({
    ...parseFromValuesOrFunc(table.options.stColumnActionsButtonProps, {
      column,
      table,
    }),
    ...parseFromValuesOrFunc(column.columnDef.stColumnActionsButtonProps, {
      column,
      table,
    }),
    ...rest,
  } as ButtonProps & { children?: Snippet });
</script>

<ST_ColumnActionMenu bind:open {header} {onOpenChange}>
  {#snippet trigger(triggerProps)}
    <Button
      aria-label={table.options.localization.columnActions}
      {...{ [ST_COLUMN_ACTIONS_ATTR]: '' }}
      size="icon-xs"
      variant="ghost"
      {...iconButtonProps}
      {...triggerProps}
      class={cn('ms-auto shrink-0', iconButtonProps.class)}
    >
      {#if iconButtonProps.children}
        {@render iconButtonProps.children()}
      {:else}
        <table.options.icons.ExpandMoreIcon />
      {/if}
    </Button>
  {/snippet}
</ST_ColumnActionMenu>
