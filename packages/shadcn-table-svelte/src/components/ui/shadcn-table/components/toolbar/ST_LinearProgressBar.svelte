<script lang="ts" generics="TData extends ST_RowData">
  import * as Collapsible from '@/components/ui/collapsible';
  import { Progress } from '@/components/ui/progress';
  import { cn } from '@/lib/utils';
  import {
    type ST_LinearProgressProps,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    isTopToolbar,
    table,
    ...rest
  }: ST_LinearProgressProps & {
    isTopToolbar: boolean;
    table: ST_TableInstance<TData>;
  } = $props();

  const progressProps = $derived({
    ...parseFromValuesOrFunc(table.options.stLinearProgressProps, {
      isTopToolbar,
      table,
    }),
    ...rest,
  });
  const progressComponentProps = $derived(progressProps.progressComponentProps);
  const collapsibleProps = $derived(progressProps.collapsibleProps);
  const isIndeterminate = $derived(progressComponentProps?.value == null);
  const showProgressBars = $derived(table.atoms.showProgressBars.get());
  const open = $derived(
    showProgressBars !== false &&
      (showProgressBars || table.atoms.isSaving.get()),
  );
</script>

<Collapsible.Root
  {...collapsibleProps as Record<string, unknown>}
  class={cn(
    'absolute w-full',
    isTopToolbar ? 'bottom-0' : 'top-0',
    collapsibleProps?.class,
  )}
  {open}
>
  <Collapsible.Content
    class="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"
  >
    <Progress
      aria-busy="true"
      aria-label={table.options.localization.loading}
      {...progressComponentProps as Record<string, unknown>}
      class={cn(
        isIndeterminate && 'st-progress-indeterminate',
        progressComponentProps?.class,
      )}
      value={progressComponentProps?.value ?? null}
    />
  </Collapsible.Content>
</Collapsible.Root>

<style>
  @keyframes -global-st-linear-progress-indeterminate {
    0% {
      left: -35%;
      right: 100%;
    }
    60% {
      left: 100%;
      right: -90%;
    }
    100% {
      left: 100%;
      right: -90%;
    }
  }

  /* The part sets the indicator's transform inline, so the reset is important. */
  :global(.st-progress-indeterminate [data-slot='progress-indicator']) {
    position: absolute;
    top: 0;
    bottom: 0;
    width: auto;
    transform: none !important;
    transition: none;
    animation: st-linear-progress-indeterminate 2.1s
      cubic-bezier(0.65, 0.815, 0.735, 0.395) infinite;
  }
</style>
