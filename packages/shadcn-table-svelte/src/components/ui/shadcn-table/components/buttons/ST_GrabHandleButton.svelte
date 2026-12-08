<script lang="ts">
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import { type ButtonProps } from '@/components/ui/shadcn-table/types';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';
  import { getSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';

  /** The grip a column or a row drags by: pass `ondragstart` and `ondragend`. */
  let {
    location = 'column',
    ...rest
  }: ButtonProps & { location?: 'column' | 'row' } = $props();

  const table = getSTContext();
  const options = $derived(table.options);
  const label = $derived(rest.title ?? options.localization.move);
</script>

<ST_Tooltip side="top" title={label}>
  {#snippet children(tooltipProps)}
    <Button
      {...mergeProps(
        tooltipProps,
        {
          'aria-label': label,
          draggable: 'true',
          onclick: (event: MouseEvent) => event.stopPropagation(),
          size: 'icon-sm',
          type: 'button',
          variant: 'ghost',
        },
        rest as Record<string, unknown>,
        { title: undefined },
      ) as ButtonProps}
      class={cn(
        'mx-[-0.1rem] my-0 cursor-grab touch-none transition-all duration-150 ease-in-out hover:bg-transparent hover:opacity-100 active:cursor-grabbing dark:hover:bg-transparent',
        location === 'row' ? 'opacity-100' : 'opacity-50',
        rest.class,
      )}
    >
      <options.icons.DragHandleIcon />
    </Button>
  {/snippet}
</ST_Tooltip>
