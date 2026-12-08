<script lang="ts" generics="TData extends ST_RowData">
  import { type HTMLAttributes } from 'svelte/elements';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';

  /**
   * The header of a column that takes no drop, while another column drags:
   * stripes over an opaque muted fill, a lock and "Fixed" (the lock alone on
   * display columns). Rendered last in the cell, so it paints over the label.
   */
  let {
    class: className,
    column,
    dragActive,
    ...rest
  }: HTMLAttributes<HTMLSpanElement> & {
    column: ST_Column<TData>;
    /** A column drag is active somewhere in the table. */
    dragActive: boolean;
  } = $props();

  const options = $derived(column.table.options);
</script>

<span
  aria-hidden="true"
  {...rest}
  class={cn(
    'pointer-events-none absolute inset-0 flex items-center justify-center gap-1 bg-[color-mix(in_srgb,var(--muted)_60%,var(--background))] bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--muted-foreground)_12%,transparent)_0_6px,transparent_6px_12px)] text-xs font-normal text-muted-foreground transition-opacity duration-150',
    dragActive ? 'opacity-100' : 'opacity-0',
    className,
  )}
>
  <options.icons.LockIcon class="size-3" />
  {#if column.columnDef.columnDefType !== 'display'}
    {options.localization.fixed}
  {/if}
</span>
