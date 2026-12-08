<script lang="ts" module>
  /**
   * True when the element's content is cut off sideways and no button inside it
   * is hovered or focused: a button (the copy button) shows its own tooltip.
   */
  const isCutOff = (element: HTMLElement | null) =>
    !!element &&
    element.scrollWidth > element.clientWidth &&
    !element.querySelector('button:is(:hover, :focus-visible)');
</script>

<script lang="ts">
  import { type Snippet } from 'svelte';
  import * as Tooltip from '@/components/ui/tooltip';
  import { cn } from '@/lib/utils';
  import { type ST_Renderable } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  /**
   * Truncates its content to one line and shows a tooltip with the full text
   * only when the content is cut off. The check runs when the tooltip is about
   * to open, so no cell needs a resize observer. Needs a `Tooltip.Provider`
   * above it; the table body gives one.
   */
  let {
    children,
    class: className,
    tooltip,
    wrap,
  }: {
    children: Snippet;
    class?: string;
    /** The tooltip content; `'value'` or undefined shows the children. */
    tooltip?: 'value' | ST_Renderable;
    /** Wrapped text is never cut off: plain span, no tooltip. */
    wrap?: boolean;
  } = $props();

  let element = $state<HTMLSpanElement | null>(null);
  let open = $state(false);
</script>

{#if wrap}
  <span class={className}>{@render children()}</span>
{:else}
  <Tooltip.Root
    bind:open={() => open, (next) => (open = next && isCutOff(element))}
  >
    <Tooltip.Trigger>
      {#snippet child({ props })}
        <!-- The part makes its trigger a tab stop; a text span is none. -->
        {@const spanProps = { ...props, tabindex: undefined }}
        <span
          {...spanProps}
          bind:this={element}
          class={cn('block min-w-0 truncate', className)}
        >
          {@render children()}
        </span>
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content class="wrap-break-word">
      {#if tooltip === undefined || tooltip === 'value'}
        {@render children()}
      {:else}
        <ST_Render value={tooltip} />
      {/if}
    </Tooltip.Content>
  </Tooltip.Root>
{/if}
