<script lang="ts" generics="TData extends ST_RowData">
  import { buttonVariants } from '@/components/ui/button';
  import { cn } from '@/lib/utils';
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';

  /**
   * Two chevrons centred in the 40 px header row, just inside the pinned
   * columns' inner edges, shown while the table is hovered and that side has
   * hidden columns. A click scrolls 80 percent of the unpinned width. Render
   * inside the wrapper `useST_HorizontalOverflow` writes to.
   */
  let { table }: { table: ST_TableInstance<TData> } = $props();

  const icons = $derived(table.options.icons);
  const localization = $derived(table.options.localization);

  // Hidden cues are `invisible`, which also drops them from the accessibility
  // tree and from hit testing; the wrapper carries `group/st-scroll`. The
  // press keeps the centring: the button's `active:` nudge would replace the
  // `-translate-y-1/2` and move the chevron from under the pointer.
  const scrollButtonClassName = cn(
    buttonVariants({ size: 'icon-xs', variant: 'ghost' }),
    'pointer-events-none invisible absolute top-5 z-5 -translate-y-1/2 bg-background text-muted-foreground opacity-0 transition-[opacity,visibility] duration-200 active:not-aria-[haspopup]:-translate-y-1/2',
  );

  const readPx = (element: HTMLElement, name: string) =>
    parseFloat(getComputedStyle(element).getPropertyValue(name)) || 0;

  const scrollByPage = (direction: -1 | 1) => {
    const box = table.refs.tableContainerRef.current;
    if (!box) return;
    const pinned = readPx(box, '--st-pin-start') + readPx(box, '--st-pin-end');
    const visible = Math.max(box.clientWidth - pinned, 0);
    const rtl = getComputedStyle(box).direction === 'rtl' ? -1 : 1;
    box.scrollBy({ behavior: 'smooth', left: direction * rtl * visible * 0.8 });
  };
</script>

<button
  aria-label={localization.scrollLeft}
  class={cn(
    scrollButtonClassName,
    'inset-s-[calc(var(--st-pin-start)+(--spacing(1)))] group-hover/st-scroll:group-data-overflow-start/st-scroll:pointer-events-auto group-hover/st-scroll:group-data-overflow-start/st-scroll:visible group-hover/st-scroll:group-data-overflow-start/st-scroll:opacity-100',
  )}
  data-slot="button"
  onclick={() => scrollByPage(-1)}
  tabindex={-1}
  type="button"
>
  <icons.ChevronLeftIcon class="rtl:rotate-180" />
</button>
<button
  aria-label={localization.scrollRight}
  class={cn(
    scrollButtonClassName,
    'inset-e-[calc(var(--st-pin-end)+var(--st-scrollbar-y)+(--spacing(1)))] group-hover/st-scroll:group-data-overflow-end/st-scroll:pointer-events-auto group-hover/st-scroll:group-data-overflow-end/st-scroll:visible group-hover/st-scroll:group-data-overflow-end/st-scroll:opacity-100',
  )}
  data-slot="button"
  onclick={() => scrollByPage(1)}
  tabindex={-1}
  type="button"
>
  <icons.ChevronRightIcon class="rtl:rotate-180" />
</button>
