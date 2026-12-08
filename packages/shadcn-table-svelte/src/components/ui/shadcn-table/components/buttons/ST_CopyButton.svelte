<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type ST_Cell,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  let {
    cell,
    children: content,
    ...rest
  }: Omit<ButtonProps, 'children'> & {
    cell: ST_Cell<TData>;
    children?: Snippet;
  } = $props();

  const table = $derived(cell.table);
  const localization = $derived(table.options.localization);
  const args = $derived({ cell, column: cell.column, row: cell.row, table });

  const buttonProps = $derived({
    ...parseFromValuesOrFunc(table.options.stCopyButtonProps, args),
    ...parseFromValuesOrFunc(cell.column.columnDef.stCopyButtonProps, args),
    ...rest,
  } as ButtonProps & { children?: Snippet });

  let copied = $state(false);
  let copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  const handleCopy = (event: MouseEvent) => {
    event.stopPropagation();
    navigator.clipboard.writeText(cell.getValue() as string);
    copied = true;
    clearTimeout(copiedTimeout);
    copiedTimeout = setTimeout(() => (copied = false), 4000);
  };

  $effect(() => () => clearTimeout(copiedTimeout));
</script>

<ST_Tooltip
  side="top"
  title={buttonProps.title ??
    (copied ? localization.copiedToClipboard : localization.clickToCopy)}
>
  {#snippet children(tooltipProps)}
    <Button
      {...mergeProps(
        tooltipProps,
        { onclick: handleCopy, size: 'sm', type: 'button', variant: 'ghost' },
        buttonProps as Record<string, unknown>,
        { children: undefined, title: undefined },
      ) as ButtonProps}
      class={cn(
        // The max width adds the negative margins back: a shrink-to-fit
        // parent is as wide as the button less its margins, and 100% of that
        // would cut the label off.
        '-m-1 h-auto max-w-[calc(100%+0.5rem)] min-w-0 shrink cursor-copy border-none bg-transparent py-0 font-[inherit] [font-size:inherit] tracking-[inherit] text-inherit [text-align:inherit] [text-transform:inherit]',
        buttonProps.class,
      )}
    >
      <!-- The label truncates, so the button never overflows its cell. -->
      <span class="min-w-0 truncate">
        {@render (buttonProps.children ?? content)?.()}
      </span>
    </Button>
  {/snippet}
</ST_Tooltip>
