<script lang="ts" generics="TData extends ST_RowData">
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Column,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';
  import ST_ColumnPinningButtons from '@/components/ui/shadcn-table/components/buttons/ST_ColumnPinningButtons.svelte';
  import ST_ShowHideColumnsMenuItems from '@/components/ui/shadcn-table/components/menus/ST_ShowHideColumnsMenuItems.svelte';
  import ST_ColumnIcon from '@/components/ui/shadcn-table/components/toolbar/ST_ColumnIcon.svelte';

  let {
    class: className,
    column,
    isNestedColumns,
    ...rest
  }: Omit<DropdownMenuPrimitive.ItemProps, 'children' | 'child'> & {
    column: ST_Column<TData>;
    isNestedColumns: boolean;
  } = $props();

  const options = $derived(column.table.options);
  const columnDef = $derived(column.columnDef);

  const handleToggleColumnHidden = () => {
    if (columnDef.columnDefType === 'group') {
      const switchChecked = column.getIsVisible();
      column.columns?.forEach((childColumn: ST_Column<TData>) => {
        childColumn.toggleVisibility(!switchChecked);
      });
    } else {
      column.toggleVisibility();
    }
  };

  const itemClassName = $derived(
    cn('my-0 flex-1 items-center justify-start -outline-offset-2', className),
  );
</script>

{#snippet label()}
  <span
    class={cn(
      'flex items-center gap-2',
      columnDef.columnDefType === 'display' && 'opacity-50',
      !column.getCanHide() && 'text-muted-foreground',
    )}
  >
    <ST_ColumnIcon {column} />
    <ST_Render value={columnDef.header} />
  </span>
{/snippet}

{#if columnDef.header && columnDef.visibleInShowHideMenu !== false}
  <!-- The pin buttons sit beside the menu item, not in it; the menu swallows
       Tab, so the controls beside the item take it. -->
  <div
    class="flex items-center gap-2 rounded-md"
    data-column={column.id}
    onkeydown={(event) => {
      if (event.key === 'Tab') event.stopPropagation();
    }}
    role="presentation"
    style="padding-left: {(column.depth + 0.5) * 2}rem"
  >
    {#if options.enableColumnPinning}
      {#if column.getCanPin()}
        <ST_ColumnPinningButtons {column} />
      {:else}
        <div class="w-17.5"></div>
      {/if}
    {/if}
    {#if options.enableHiding}
      <DropdownMenu.CheckboxItem
        bind:checked={() => column.getIsVisible(), handleToggleColumnHidden}
        disabled={!column.getCanHide()}
        {...rest}
        class={itemClassName}
      >
        {@render label()}
      </DropdownMenu.CheckboxItem>
    {:else}
      <DropdownMenu.Item {...rest} class={itemClassName}>
        {@render label()}
      </DropdownMenu.Item>
    {/if}
  </div>
  {#each column.columns ?? [] as child, index (`${index}-${child.id}`)}
    <ST_ShowHideColumnsMenuItems column={child} {isNestedColumns} />
  {/each}
{/if}
