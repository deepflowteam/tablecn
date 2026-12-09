<script lang="ts" generics="TData extends ST_RowData">
  import { untrack } from 'svelte';
  import { Slider } from '@/components/ui/slider';
  import {
    type SliderProps,
    type ST_Header,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { getColumnFilterFnName } from '@/components/ui/shadcn-table/shared/utils/column.utils';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';

  let {
    header,
    ...rest
  }: Partial<SliderProps> & { header: ST_Header<TData> } = $props();

  const table = $derived(header.table);
  const options = $derived(table.options);
  const column = $derived(header.column);
  const columnDef = $derived(column.columnDef);

  const currentFilterOption = $derived.by(() => {
    table.atoms.columnFilterFns.get();
    return getColumnFilterFnName(columnDef);
  });

  const showChangeModeButton = $derived(
    options.enableColumnFilterModes &&
      columnDef.enableColumnFilterModes !== false,
  );

  const sliderProps = $derived({
    ...parseFromValuesOrFunc(options.stFilterSliderProps, { column, table }),
    ...parseFromValuesOrFunc(columnDef.stFilterSliderProps, { column, table }),
    ...rest,
  } as Partial<SliderProps>);

  const bounds = $derived.by((): [number, number] => {
    let [min, max] =
      sliderProps.min !== undefined && sliderProps.max !== undefined
        ? [sliderProps.min, sliderProps.max]
        : ((options.enableFacetedValues
            ? column.getFacetedMinMaxValues()
            : undefined) ?? [0, 1]);
    if (Array.isArray(min)) min = min[0];
    if (Array.isArray(max)) max = max[0];
    return [(min as number | null) ?? 0, (max as number | null) ?? 1];
  });
  const min = $derived(bounds[0]);
  const max = $derived(bounds[1]);

  let filterValues = $state(untrack(() => [min, max]));

  // An outside filter change or a new facet range resets the thumbs.
  $effect.pre(() => {
    const columnFilterValue = column.getFilterValue();
    const range = [min, max];
    untrack(() => {
      if (columnFilterValue === undefined) {
        filterValues = range;
      } else if (Array.isArray(columnFilterValue)) {
        filterValues = columnFilterValue as number[];
      }
    });
  });

  const attachSlider = (node: HTMLElement) => {
    const refs = table.refs.filterInputRefs.current;
    const key = `${column.id}-0`;
    const thumb = node.querySelector<HTMLInputElement>(
      '[data-slot="slider-thumb"]',
    );
    if (!thumb) return;
    refs[key] = thumb;
    return () => {
      if (refs[key] === thumb) delete refs[key];
    };
  };
</script>

<div class="flex flex-col">
  <!-- The slider root is always full width, so this row insets it by the
       thumb radius to keep the thumbs inside the cell, and gives the thumbs
       the text fields' height. -->
  <div class="flex h-8 items-center px-1.5">
    <Slider
      {max}
      {min}
      onkeydown={(event: KeyboardEvent) => {
        // The arrow keys move the thumb, not the focus to the next cell.
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.stopPropagation();
        }
      }}
      onValueCommit={(values: number[]) => {
        const range = values as [number, number];
        if (range[0] <= min && range[1] >= max) {
          column.setFilterValue(undefined);
        } else {
          column.setFilterValue(range);
        }
      }}
      {...sliderProps as Record<string, unknown>}
      {@attach attachSlider}
      type="multiple"
      bind:value={filterValues}
    />
  </div>
  {#if showChangeModeButton}
    <p
      class="mt-1.5 block text-xs leading-[0.8rem] whitespace-nowrap text-muted-foreground"
    >
      {options.localization.filterMode.replace(
        '{filterType}',
        options.localization[
          `filter${
            currentFilterOption?.charAt(0)?.toUpperCase() +
            currentFilterOption?.slice(1)
          }` as keyof typeof options.localization
        ] as string,
      )}
    </p>
  {/if}
</div>
