<script lang="ts" generics="TData extends ST_RowData">
  import { type Component } from 'svelte';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_IconProps,
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  /** The column's `columnDef.icon`, or nothing when it has none. */
  let {
    class: className = 'text-muted-foreground',
    column,
  }: { class?: string; column: ST_Column<TData> } = $props();

  const icon = $derived(column.columnDef.icon);
</script>

{#if typeof icon === 'function'}
  {@const Icon = icon as Component<ST_IconProps>}
  <Icon aria-hidden class={cn('size-3.5 shrink-0', className)} />
{:else}
  <ST_Render value={icon as ST_Renderable} />
{/if}
