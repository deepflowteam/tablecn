<script lang="ts" module>
  /** Trigger nodes whose aria-label this component wrote, so a title change updates it. */
  const labelledByTooltip = new WeakSet<Element>();

  const LABEL_TARGET_SELECTOR =
    'button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="checkbox"]';

  /**
   * The tooltip does not name an unnamed trigger. Give the trigger (or the
   * control it wraps) the title as its accessible name when it has no text
   * content and no label of its own.
   */
  const applyTooltipLabel = (node: HTMLElement, title: string) => {
    if (!title) return;
    const target = node.matches(LABEL_TARGET_SELECTOR)
      ? node
      : (node.querySelector<HTMLElement>(LABEL_TARGET_SELECTOR) ?? node);
    if (!labelledByTooltip.has(target)) {
      if (
        target.hasAttribute('aria-label') ||
        target.hasAttribute('aria-labelledby') ||
        target.textContent?.trim()
      ) {
        return;
      }
      labelledByTooltip.add(target);
    }
    target.setAttribute('aria-label', title);
  };
</script>

<script lang="ts">
  import { type Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import * as Tooltip from '@/components/ui/tooltip';

  let {
    children,
    delayDuration = 1000,
    disableHoverListener = false,
    disableHoverableContent = true,
    open = $bindable(false),
    side = 'bottom',
    title,
  }: {
    /** The trigger: spread the props on one element or component. */
    children: Snippet<[Record<string, unknown>]>;
    delayDuration?: number;
    disableHoverListener?: boolean;
    disableHoverableContent?: boolean;
    open?: boolean;
    side?: 'bottom' | 'left' | 'right' | 'top';
    title?: string | null;
  } = $props();

  const labelKey = createAttachmentKey();
  const attachLabel = (node: HTMLElement) => {
    if (title) applyTooltipLabel(node, title);
  };
</script>

{#if disableHoverListener || !title}
  {@render children({})}
{:else}
  <Tooltip.Provider {delayDuration} {disableHoverableContent}>
    <Tooltip.Root bind:open>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          {@render children({ ...props, [labelKey]: attachLabel })}
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content {side}>{title}</Tooltip.Content>
    </Tooltip.Root>
  </Tooltip.Provider>
{/if}
