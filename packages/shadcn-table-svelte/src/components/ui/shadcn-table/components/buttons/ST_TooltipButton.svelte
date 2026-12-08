<script lang="ts">
  import { type Snippet } from 'svelte';
  import { mergeProps } from 'bits-ui';
  import { Button } from '@/components/ui/button';
  import { type ButtonProps } from '@/components/ui/shadcn-table/types';
  import ST_Tooltip from '@/components/ui/shadcn-table/components/buttons/ST_Tooltip.svelte';

  /**
   * An icon button inside a tooltip, also for use as a menu or popover
   * trigger: spread the trigger's props on it and they reach the button
   * inside the tooltip, their handlers chained with the tooltip's.
   */
  let {
    children: content,
    open = $bindable(false),
    tooltip,
    ...rest
  }: ButtonProps & {
    children?: Snippet;
    /** Whether the tooltip shows. */
    open?: boolean;
    tooltip: string;
  } = $props();
</script>

<ST_Tooltip bind:open title={tooltip}>
  {#snippet children(tooltipProps)}
    <Button {...mergeProps(rest, tooltipProps) as ButtonProps}>
      {@render content?.()}
    </Button>
  {/snippet}
</ST_Tooltip>
