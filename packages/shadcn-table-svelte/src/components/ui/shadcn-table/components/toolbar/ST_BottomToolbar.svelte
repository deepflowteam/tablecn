<script lang="ts" generics="TData extends ST_RowData">
  import { MediaQuery } from 'svelte/reactivity';
  import { cn } from '@/lib/utils';
  import { attachRef } from '@/components/ui/shadcn-table/hooks/attachRef';
  import {
    type DivProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_LinearProgressBar from '@/components/ui/shadcn-table/components/toolbar/ST_LinearProgressBar.svelte';
  import ST_TablePagination from '@/components/ui/shadcn-table/components/toolbar/ST_TablePagination.svelte';
  import ST_ToolbarAlertBanner from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarAlertBanner.svelte';
  import ST_ToolbarDropZone from '@/components/ui/shadcn-table/components/toolbar/ST_ToolbarDropZone.svelte';

  let {
    table,
    ...rest
  }: DivProps & { table: ST_TableInstance<TData> } = $props();

  const options = $derived(table.options);
  const isMobile = new MediaQuery('max-width: 720px', false);

  const toolbarProps = $derived({
    ...parseFromValuesOrFunc(options.stBottomToolbarProps, { table }),
    ...rest,
  });
  const stackAlertBanner = $derived(
    isMobile.current || !!options.renderBottomToolbarCustomActions,
  );
</script>

<!-- The frame holds the toolbar in full screen too; its top edge is the same
     hairline as the lines between rows. -->
<div
  {...toolbarProps}
  {@attach attachRef(table.refs.bottomToolbarRef)}
  class={cn(
    'relative z-1 grid min-h-12 flex-wrap-reverse items-start overflow-hidden border-t bg-background transition-all duration-150 ease-in-out',
    toolbarProps.class,
  )}
  data-slot="st-bottom-toolbar"
>
  <ST_LinearProgressBar isTopToolbar={false} {table} />
  {#if options.positionToolbarAlertBanner === 'bottom'}
    <ST_ToolbarAlertBanner {stackAlertBanner} {table} />
  {/if}
  {#if ['both', 'bottom'].includes(options.positionToolbarDropZone ?? '')}
    <ST_ToolbarDropZone {table} />
  {/if}
  <div class="box-border flex w-full items-center justify-between p-2">
    {#if options.renderBottomToolbarCustomActions}
      <ST_Render value={options.renderBottomToolbarCustomActions({ table })} />
    {:else}
      <span></span>
    {/if}
    <div
      class={cn(
        'top-0 inset-e-0 flex justify-end',
        stackAlertBanner ? 'relative' : 'absolute',
      )}
    >
      {#if options.enablePagination && ['both', 'bottom'].includes(options.positionPagination ?? '')}
        <ST_TablePagination position="bottom" {table} />
      {/if}
    </div>
  </div>
</div>
