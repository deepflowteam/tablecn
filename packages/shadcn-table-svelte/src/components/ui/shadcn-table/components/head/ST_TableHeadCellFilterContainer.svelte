<script lang="ts" module>
  // The subheader filter's inline padding, the label row's in ST_TableHeadCell
  // per density.
  const subheaderPadding = {
    comfortable: 'px-3',
    compact: 'px-2',
    spacious: 'px-4',
  } as const;
</script>

<script lang="ts" generics="TData extends ST_RowData">
  import * as Collapsible from '@/components/ui/collapsible';
  import { cn } from '@/lib/utils';
  import {
    type CollapseProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterInfo } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import ST_FilterCheckbox from '@/components/ui/shadcn-table/components/inputs/ST_FilterCheckbox.svelte';
  import ST_FilterRangeFields from '@/components/ui/shadcn-table/components/inputs/ST_FilterRangeFields.svelte';
  import ST_FilterRangeSlider from '@/components/ui/shadcn-table/components/inputs/ST_FilterRangeSlider.svelte';
  import ST_FilterTextField from '@/components/ui/shadcn-table/components/inputs/ST_FilterTextField.svelte';

  let {
    header,
    open,
    ...rest
  }: Omit<CollapseProps, 'children' | 'child'> & {
    header: ST_Header<TData>;
  } = $props();

  const table = $derived(header.table);
  const column = $derived(header.column);
  const filterVariant = $derived(column.columnDef.filterVariant);
  const isSubheader = $derived(
    table.options.columnFilterDisplayMode === 'subheader',
  );
  const isRangeFilter = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return getColumnFilterInfo({ header, table }).isRangeFilter;
  });
  const isOpen = $derived(
    open ??
      (table.atoms.showColumnFilters.get() ||
        table.options.columnFilterDisplayMode === 'popover'),
  );
</script>

<!-- The focus ring's room: a negative margin and the same padding in a
     popover, the inline padding in the subheader, which also keeps the inputs
     off the cell's bottom edge. In the subheader the filter adds no width to
     the th (contain-inline-size): the column keeps its size and clips what is
     wider. -->
<Collapsible.Root {...rest} bind:open={() => isOpen, () => {}}>
  <Collapsible.Content
    class={cn(
      isSubheader
        ? cn(
            '-mt-0.75 overflow-hidden pt-0.75 pb-2 contain-inline-size',
            subheaderPadding[table.atoms.density.get()],
          )
        : '-m-0.75 p-0.75',
      'data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down',
    )}
  >
    {#snippet child({ props })}
      <!-- The inputs exist only while the panel shows or animates out. -->
      <div {...props}>
        {#if !props.hidden}
          {#if filterVariant === 'checkbox'}
            <ST_FilterCheckbox {column} />
          {:else if filterVariant === 'range-slider'}
            <ST_FilterRangeSlider {header} />
          {:else if isRangeFilter}
            <ST_FilterRangeFields {header} />
          {:else}
            <ST_FilterTextField {header} />
          {/if}
        {/if}
      </div>
    {/snippet}
  </Collapsible.Content>
</Collapsible.Root>
