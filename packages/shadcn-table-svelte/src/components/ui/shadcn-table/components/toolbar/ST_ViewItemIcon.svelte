<script lang="ts" generics="TData extends ST_RowData">
  import { type Component } from 'svelte';
  import { cn } from '@/lib/utils';
  import {
    type ST_IconProps,
    type ST_RowData,
    type ST_TableInstance,
    type ST_ViewSettingsItemId,
  } from '@/components/ui/shadcn-table/types';

  /**
   * The item's icon for its current value, keyed by the value so a change
   * plays the swap animation.
   */
  let {
    class: className,
    id,
    table,
  }: {
    class?: string;
    id: ST_ViewSettingsItemId;
    table: ST_TableInstance<TData>;
  } = $props();

  const [Icon, value] = $derived.by((): [Component<ST_IconProps>, string] => {
    const { icons } = table.options;
    const viewSettings = table.atoms.viewSettings.get();
    const density = table.atoms.density.get();
    switch (id) {
      case 'columns':
        return [icons.ViewColumnIcon, 'columns'];
      case 'density':
        return [
          density === 'compact'
            ? icons.DensitySmallIcon
            : density === 'comfortable'
              ? icons.DensityMediumIcon
              : icons.DensityLargeIcon,
          density,
        ];
      case 'gridLines':
        return [
          {
            all: icons.GridLinesAllIcon,
            columns: icons.GridLinesColumnsIcon,
            none: icons.GridLinesNoneIcon,
            rows: icons.GridLinesRowsIcon,
          }[viewSettings.gridLines],
          viewSettings.gridLines,
        ];
      case 'rowNumbers':
        return viewSettings.rowNumbers
          ? [icons.RowNumbersOnIcon, 'on']
          : [icons.RowNumbersOffIcon, 'off'];
      case 'stickyHeader':
        return viewSettings.stickyHeader
          ? [icons.StickyHeaderOnIcon, 'on']
          : [icons.StickyHeaderOffIcon, 'off'];
      case 'striped':
        return viewSettings.striped
          ? [icons.StripedOnIcon, 'on']
          : [icons.StripedOffIcon, 'off'];
      case 'wrapText':
        // The icon shows what a click does: wrap while off, single line while on.
        return viewSettings.wrapText
          ? [icons.SingleLineIcon, 'on']
          : [icons.WrapTextIcon, 'off'];
    }
  });
</script>

{#key value}
  <Icon
    class={cn(
      'animate-in duration-200 fade-in zoom-in-75 motion-reduce:animate-none',
      className,
    )}
  />
{/key}
