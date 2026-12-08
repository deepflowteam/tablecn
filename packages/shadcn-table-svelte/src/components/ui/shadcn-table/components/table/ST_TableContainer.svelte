<script lang="ts" generics="TData extends ST_RowData">
  import { cn } from '@/lib/utils';
  import ST_CellActionMenu from '@/components/ui/shadcn-table/components/menus/ST_CellActionMenu.svelte';
  import ST_EditRowModal from '@/components/ui/shadcn-table/components/modals/ST_EditRowModal.svelte';
  import ST_ScrollButtons from '@/components/ui/shadcn-table/components/table/ST_ScrollButtons.svelte';
  import ST_Table from '@/components/ui/shadcn-table/components/table/ST_Table.svelte';
  import ST_TableLoadingOverlay from '@/components/ui/shadcn-table/components/table/ST_TableLoadingOverlay.svelte';
  import { useST_HorizontalOverflow } from '@/components/ui/shadcn-table/hooks/useST_HorizontalOverflow';
  import {
    type DivProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    table,
    ...rest
  }: DivProps & { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const tableContainerProps = $derived({
    ...parseFromValuesOrFunc(options.stTableContainerProps, { table }),
    ...rest,
  });

  // State, not only the ref: the body's virtualizer waits for this element,
  // and a child's effects run before the parent's `bind:this` lands.
  let containerElement = $state<HTMLDivElement | null>(null);
  let scrollWrapper = $state<HTMLDivElement | null>(null);

  $effect(() => {
    table.refs.tableContainerRef.current = containerElement;
  });

  $effect(() => {
    if (!scrollWrapper || !containerElement) return;
    return useST_HorizontalOverflow({
      box: containerElement,
      table,
      wrapper: scrollWrapper,
    });
  });

  const isFullScreen = $derived(table.atoms.isFullScreen.get());
  const loading = $derived.by(() => {
    const showLoadingOverlay = table.atoms.showLoadingOverlay.get();
    return (
      showLoadingOverlay !== false &&
      !!(table.atoms.isLoading.get() || showLoadingOverlay)
    );
  });

  const hasEditModal = $derived(
    options.createDisplayMode === 'modal' || options.editDisplayMode === 'modal',
  );
  const editModalOpen = $derived(
    (options.createDisplayMode === 'modal' &&
      !!table.atoms.creatingRow.get()) ||
      (options.editDisplayMode === 'modal' && !!table.atoms.editingRow.get()),
  );

  // A sticky header needs the box to own the y axis. By choice it caps at
  // 70vh; forced by row virtualization it keeps the full height.
  const maxHeight = $derived(
    isFullScreen
      ? undefined
      : options.enableRowVirtualization
        ? 'max-height: var(--st-sticky-max-height, clamp(350px, calc(100vh - var(--st-toolbar-height, 0px)), 9999px))'
        : table.atoms.viewSettings.get().stickyHeader
          ? 'max-height: var(--st-sticky-max-height, 70vh)'
          : undefined,
  );
</script>

<div
  bind:this={scrollWrapper}
  class={cn(
    'group/st-scroll relative flex min-h-0 flex-col',
    isFullScreen && 'flex-1',
  )}
  data-slot="st-scroll-wrapper"
>
  <!-- Thin, always-visible scrollbars so the horizontal bar is not hidden by
       overlay scrollbars on macOS. Chromium ignores the ::-webkit-scrollbar
       rules once scrollbar-width is set, so scrollbar-width: thin only applies
       in engines without ::-webkit-scrollbar support. -->
  <div
    aria-busy={loading}
    aria-describedby={loading ? `st-progress-${options.id}` : undefined}
    {...tableContainerProps}
    bind:this={containerElement}
    class={cn(
      'relative max-w-full min-w-0 overflow-auto supports-[not_selector(::-webkit-scrollbar)]:scrollbar-thin [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent',
      isFullScreen && 'min-h-0 flex-1',
      tableContainerProps.class,
    )}
    data-slot="st-table-container"
    style={[maxHeight, tableContainerProps.style].filter(Boolean).join('; ') ||
      undefined}
  >
    {#if loading}
      <ST_TableLoadingOverlay {table} />
    {/if}
    <ST_Table scrollElement={containerElement} {table} />
    {#if hasEditModal}
      <ST_EditRowModal open={editModalOpen} />
    {/if}
    {#if options.enableCellActions}
      <ST_CellActionMenu {table} />
    {/if}
  </div>
  {#if options.enableScrollButtons === true}
    <ST_ScrollButtons {table} />
  {/if}
</div>
