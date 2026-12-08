<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_TableContainer from '@/components/ui/shadcn-table/components/table/ST_TableContainer.svelte';
  import ST_ViewPendingScript, {
    ST_VIEW_PENDING_ATTR,
  } from '@/components/ui/shadcn-table/components/table/ST_ViewPendingScript.svelte';
  import ST_HeaderFilterEditor from '@/components/ui/shadcn-table/components/toolbar/ST_HeaderFilterEditor.svelte';
  import ST_BottomToolbar from '@/components/ui/shadcn-table/components/toolbar/ST_BottomToolbar.svelte';
  import ST_TopToolbar from '@/components/ui/shadcn-table/components/toolbar/ST_TopToolbar.svelte';
  import {
    type DivProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import { getST_ViewSettingsKey } from '@/components/ui/shadcn-table/hooks/useST_ViewPersistence.svelte';

  let {
    table,
    ...rest
  }: DivProps & { table: ST_TableInstance<TData> } = $props();

  const editableSelector = 'input, textarea, select, [contenteditable]';

  const options = $derived(table.options);
  const layoutDivProps = $derived({
    ...parseFromValuesOrFunc(options.stTableLayoutProps, { table }),
    ...rest,
  });
  const topToolbar = $derived(
    parseFromValuesOrFunc(options.renderTopToolbar, { table }),
  );
  const bottomToolbar = $derived(
    parseFromValuesOrFunc(options.renderBottomToolbar, { table }),
  );
  const isFullScreen = $derived(table.atoms.isFullScreen.get());
  const storageKey = $derived(getST_ViewSettingsKey(table));

  // The pending mark is cleared once the stored view is applied; aria-busy
  // follows it.
  $effect(() => {
    const root = table.refs.tableLayoutRef.current;
    if (!storageKey || !root || typeof MutationObserver === 'undefined') return;
    const clearBusy = () => {
      if (!root.hasAttribute(ST_VIEW_PENDING_ATTR)) {
        root.removeAttribute('aria-busy');
      }
    };
    const observer = new MutationObserver(clearBusy);
    observer.observe(root, { attributeFilter: [ST_VIEW_PENDING_ATTR] });
    clearBusy();
    return () => observer.disconnect();
  });

  const leavesFullScreen = (event: KeyboardEvent) =>
    event.key === 'Escape' &&
    !(event.target instanceof Element && event.target.closest(editableSelector));

  // While full screen the document listens in the capture phase, because an
  // open tooltip can stop Escape before it reaches the container.
  $effect(() => {
    if (!isFullScreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        leavesFullScreen(event) &&
        event.target instanceof Element &&
        event.target.closest('[data-st-full-screen]')
      ) {
        table.setIsFullScreen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  });
  // The toolbar height is observed and written to a CSS variable the scroll
  // box's sticky max height reads. Here, after every child mounted, so both
  // toolbar refs are set.
  $effect(() => {
    const container = table.refs.tableContainerRef.current;
    if (!container) return;
    const toolbars = [
      options.enableTopToolbar ? table.refs.topToolbarRef.current : null,
      options.enableBottomToolbar ? table.refs.bottomToolbarRef.current : null,
    ];
    const measureToolbars = () => {
      container.style.setProperty(
        '--st-toolbar-height',
        `${toolbars.reduce((sum, toolbar) => sum + (toolbar?.offsetHeight ?? 0), 0)}px`,
      );
    };
    measureToolbars();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measureToolbars);
    toolbars.forEach((toolbar) => toolbar && observer.observe(toolbar));
    return () => observer.disconnect();
  });
</script>

<!-- The root declares the four tint tokens the cells read, light then dark;
     every token is an opaque mix with the background, so pinned cells stay
     opaque. Without relative colour syntax the edge shadow falls back to the
     border colour. Full screen is a padded window: the table frame keeps its
     border and radius inside it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex (the container takes focus only while full screen, so Escape reaches it) -->
<div
  data-slot="st-table-layout"
  data-st-full-screen=""
  tabindex={isFullScreen ? -1 : undefined}
  {...layoutDivProps}
  {@attach attachRef(table.refs.tableLayoutRef)}
  class={cn(
    'group/st relative flex flex-col gap-2 [--st-edge-shadow:oklch(from_var(--background)_calc(l-0.08)_c_h)] [--st-hover:color-mix(in_srgb,var(--border)_50%,var(--background))] [--st-selected:color-mix(in_srgb,var(--primary)_20%,var(--background))] [--st-stripe:color-mix(in_srgb,var(--muted)_70%,var(--background))] supports-[not(color:oklch(from_red_l_c_h))]:[--st-edge-shadow:var(--border)] dark:[--st-hover:color-mix(in_srgb,var(--muted)_55%,var(--background))] dark:[--st-stripe:color-mix(in_srgb,var(--muted)_25%,var(--background))]',
    isFullScreen &&
      'fixed inset-0 z-50 m-0 flex h-dvh max-h-dvh w-dvw max-w-dvw flex-col bg-background p-4',
    layoutDivProps.class,
  )}
  onkeydown={(event) => {
    layoutDivProps.onkeydown?.(event);
    if (leavesFullScreen(event)) table.setIsFullScreen(false);
  }}
>
  {#if storageKey}
    <ST_ViewPendingScript {storageKey} {table} />
  {/if}
  {#if options.enableTopToolbar}
    {#if topToolbar != null}
      <ST_Render value={topToolbar} />
    {:else}
      <ST_TopToolbar {table} />
    {/if}
  {/if}
  <!-- Outside the toolbar slot, so a custom toolbar keeps the column menu's
       Filter item working in chips mode. -->
  <ST_HeaderFilterEditor {table} />
  <!-- The bordered frame holds the scroll box and the bottom toolbar, with no
       inner padding. -->
  <div
    class={cn(
      'relative flex min-h-0 flex-col overflow-hidden rounded-md border bg-background shadow',
      isFullScreen && 'flex-1',
    )}
    data-slot="st-table-frame"
  >
    <ST_TableContainer {table} />
    {#if options.enableBottomToolbar}
      {#if bottomToolbar != null}
        <ST_Render value={bottomToolbar} />
      {:else}
        <ST_BottomToolbar {table} />
      {/if}
    {/if}
  </div>
</div>
