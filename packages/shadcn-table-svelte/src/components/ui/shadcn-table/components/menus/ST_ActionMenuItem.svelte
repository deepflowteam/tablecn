<script lang="ts" generics="TData extends ST_RowData">
  import { type ComponentProps } from 'svelte';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Renderable,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import { getSTContext } from '@/components/ui/shadcn-table/context/ST_TableContext';

  let {
    class: className,
    divider,
    icon,
    label,
    onOpenSubMenu,
    ...rest
  }: Omit<ComponentProps<typeof DropdownMenu.Item>, 'children' | 'child'> & {
    divider?: boolean;
    icon: ST_Renderable;
    label: string;
    /**
     * When set, the item shows a submenu arrow. Not called: a submenu opens
     * through `DropdownMenu.Sub`.
     */
    onOpenSubMenu?: (event: MouseEvent) => void;
  } = $props();

  const table = getSTContext<TData>();
</script>

<DropdownMenu.Item
  {...rest}
  class={cn(
    'my-0 items-center justify-between',
    divider && 'border-b bg-clip-padding',
    className,
  )}
>
  <div class="flex items-center whitespace-nowrap">
    <span class="inline-flex min-w-9 shrink-0"><ST_Render value={icon} /></span>
    {label}
  </div>
  {#if onOpenSubMenu}
    <table.options.icons.ArrowRightIcon aria-hidden="true" />
  {/if}
</DropdownMenu.Item>
