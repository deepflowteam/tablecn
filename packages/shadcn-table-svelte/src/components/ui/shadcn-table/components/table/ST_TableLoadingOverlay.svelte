<script lang="ts" generics="TData extends ST_RowData">
  import { Spinner } from '@/components/ui/spinner';
  import {
    type ST_CircularProgressProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  let {
    table,
    ...rest
  }: ST_CircularProgressProps & { table: ST_TableInstance<TData> } = $props();

  const progressProps = $derived({
    ...parseFromValuesOrFunc(table.options.stCircularProgressProps, { table }),
    ...rest,
  });
  // `Component` replaces the spinner and is not one of its props.
  const spinnerProps = $derived({ ...progressProps, Component: undefined });
</script>

<div
  class="absolute inset-0 z-3 flex max-h-screen w-full items-center justify-center bg-background/50"
  data-slot="st-loading-overlay"
>
  {#if progressProps.Component != null}
    <ST_Render value={progressProps.Component} />
  {:else}
    <Spinner
      aria-label={table.options.localization.loading}
      id="st-progress-{table.options.id}"
      {...spinnerProps}
    />
  {/if}
</div>
