<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { renderSnippet } from '@tanstack/svelte-table';
  import { Alert, AlertTitle } from '@/components/ui/alert';
  import { badgeVariants } from '@/components/ui/badge';
  import { Button } from '@/components/ui/button';
  import * as Collapsible from '@/components/ui/collapsible';
  import { cn } from '@/lib/utils';
  import {
    type ButtonProps,
    type DivProps,
    type ST_Renderable,
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import { getST_SelectAllHandler } from '@/components/ui/shadcn-table/shared/utils/row.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_SelectCheckbox from '@/components/ui/shadcn-table/components/inputs/ST_SelectCheckbox.svelte';

  let {
    stackAlertBanner = false,
    table,
    ...rest
  }: DivProps & {
    stackAlertBanner?: boolean;
    table: ST_TableInstance<TData>;
  } = $props();

  const options = $derived(table.options);
  const localization = $derived(options.localization);
  const position = $derived(options.positionToolbarAlertBanner);

  const alertProps = $derived({
    ...parseFromValuesOrFunc(options.stToolbarAlertBannerProps, { table }),
    ...rest,
  } as DivProps & { children?: Snippet });
  const chipProps = $derived(
    parseFromValuesOrFunc(options.stToolbarAlertBannerChipProps, {
      table,
    }) as ButtonProps | undefined,
  );

  const density = $derived(table.atoms.density.get());
  const grouping = $derived(table.atoms.grouping.get());
  const totalRowCount = $derived(
    options.rowCount ?? table.getCoreRowModel().rows.length,
  );
  const selectedRowCount = $derived(
    options.manualPagination
      ? Object.values(table.atoms.rowSelection.get()).filter(Boolean).length
      : table.getFilteredSelectedRowModel().rows.length,
  );
  const hasSelectedAlert = $derived(selectedRowCount > 0);
  const hasGroupedAlert = $derived(grouping.length > 0);

  const customContent = $derived(
    options.renderToolbarAlertBannerContent?.({
      groupedAlert: hasGroupedAlert
        ? renderSnippet(groupedAlert, undefined)
        : null,
      selectedAlert: hasSelectedAlert
        ? renderSnippet(selectedAlert, undefined)
        : null,
      table,
    }) as ST_Renderable,
  );
</script>

{#snippet selectedAlert()}
  <div class="flex flex-row items-center gap-4">
    {localization.selectedCountOfRowCountRowsSelected
      ?.replace(
        '{selectedCount}',
        selectedRowCount.toLocaleString(localization.language),
      )
      ?.replace('{rowCount}', totalRowCount.toLocaleString(localization.language))}
    <Button
      onclick={(event: MouseEvent) =>
        getST_SelectAllHandler({ table })(event, false, true)}
      size="sm"
      variant="ghost"
    >
      {localization.clearSelection}
    </Button>
  </div>
{/snippet}

{#snippet groupedAlert()}
  <span>
    {localization.groupedBy}
    {#each grouping as columnId, index (`${index}-${columnId}`)}
      {index > 0 ? localization.thenBy : ''}
      <button
        type="button"
        {...chipProps}
        class={cn(badgeVariants({ variant: 'secondary' }), chipProps?.class)}
        onclick={() => table.getColumn(columnId)?.toggleGrouping()}
      >
        <ST_Render
          value={table.getColumn(columnId)?.columnDef.header as ST_Renderable}
        />
        <options.icons.CancelIcon />
      </button>
    {/each}
  </span>
{/snippet}

<Collapsible.Root
  open={table.atoms.showAlertBanner.get() || hasSelectedAlert || hasGroupedAlert}
>
  <Collapsible.Content
    class={stackAlertBanner
      ? 'overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down'
      : undefined}
  >
    <Alert
      {...alertProps}
      class={cn(
        'relative inset-s-0 inset-e-0 top-0 z-2 w-full',
        !stackAlertBanner && position === 'bottom' && '-mb-4',
        alertProps.class,
      )}
    >
      <div class="col-start-2 w-full min-w-0">
        {#if options.renderToolbarAlertBannerContent}
          <ST_Render value={customContent} />
        {:else}
          {#if alertProps.title}
            <AlertTitle>{alertProps.title}</AlertTitle>
          {/if}
          <div
            class={cn(
              'flex flex-col',
              position !== 'head-overlay'
                ? 'px-4 py-2'
                : density === 'spacious'
                  ? 'px-5 py-3'
                  : density === 'comfortable'
                    ? 'px-3 py-2'
                    : 'px-2 py-1',
            )}
          >
            {#if alertProps.children}
              {@render alertProps.children()}
              {#if hasSelectedAlert || hasGroupedAlert}<br />{/if}
            {/if}
            <div class="flex">
              {#if options.enableRowSelection && options.enableSelectAll && position === 'head-overlay'}
                <ST_SelectCheckbox {table} />
              {/if}
              {#if hasSelectedAlert}
                {@render selectedAlert()}
              {/if}
            </div>
            {#if hasSelectedAlert && hasGroupedAlert}<br />{/if}
            {#if hasGroupedAlert}
              {@render groupedAlert()}
            {/if}
          </div>
        {/if}
      </div>
    </Alert>
  </Collapsible.Content>
</Collapsible.Root>
