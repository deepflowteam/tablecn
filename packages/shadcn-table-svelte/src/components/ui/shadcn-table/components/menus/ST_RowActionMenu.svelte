<script lang="ts" generics="TData extends ST_RowData">
  import { type Snippet } from 'svelte';
  import { type DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
  import { renderComponent } from '@tanstack/svelte-table';
  import * as DropdownMenu from '@/components/ui/dropdown-menu';
  import { cn } from '@/lib/utils';
  import {
    type ST_Renderable,
    type ST_Row,
    type ST_RowData,
  } from '@/components/ui/shadcn-table/types';
  import { parseFromValuesOrFunc } from '@/components/ui/shadcn-table/shared/utils/utils';
  import ST_ActionMenuItem from '@/components/ui/shadcn-table/components/menus/ST_ActionMenuItem.svelte';
  import ST_Render from '@/components/ui/shadcn-table/components/ST_Render.svelte';

  let {
    anchorEl = null,
    class: className,
    handleEdit,
    onOpenChange,
    open = $bindable(false),
    row,
    setAnchorEl,
    staticRowIndex,
    trigger,
    ...rest
  }: Omit<DropdownMenuPrimitive.ContentProps, 'children' | 'child'> & {
    /** Opens the menu over this element when no `trigger` is given; `null` while closed. */
    anchorEl?: HTMLElement | null;
    handleEdit: (event: Event) => void;
    /** Called when the menu opens or closes from its `trigger`. */
    onOpenChange?: (open: boolean) => void;
    /** Whether the menu is open, with a `trigger`. */
    open?: boolean;
    row: ST_Row<TData>;
    /** Clears the anchor when the anchored menu closes. */
    setAnchorEl?: (anchorEl: HTMLElement | null) => void;
    staticRowIndex?: number;
    /**
     * The element that opens the menu: spread the props on a button. They
     * carry `disabled` while the menu has no items.
     */
    trigger?: Snippet<[Record<string, unknown>]>;
  } = $props();

  const table = $derived(row.table);
  const options = $derived(table.options);

  const setOpen = (next: boolean) => {
    if (trigger) {
      open = next;
      onOpenChange?.(next);
    } else if (!next) {
      setAnchorEl?.(null);
    }
  };

  const showEditItem = $derived(
    !!parseFromValuesOrFunc(options.enableEditing, row) &&
      ['modal', 'row'].includes(options.editDisplayMode!),
  );
  const rowActionMenuItems = $derived<ST_Renderable[]>(
    options.renderRowActionMenuItems?.({
      closeMenu: () => setOpen(false),
      row,
      staticRowIndex,
      table,
    }) ?? [],
  );
</script>

{#if !showEditItem && !rowActionMenuItems.length}
  {@render trigger?.({ disabled: true })}
{:else}
  <DropdownMenu.Root bind:open={() => (trigger ? open : !!anchorEl), setOpen}>
    {#if trigger}
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          {@render trigger(props)}
        {/snippet}
      </DropdownMenu.Trigger>
    {/if}
    <DropdownMenu.Content
      align="start"
      customAnchor={trigger ? undefined : anchorEl}
      onclick={(event) => event.stopPropagation()}
      onCloseAutoFocus={trigger
        ? undefined
        : (event) => {
            event.preventDefault();
            anchorEl?.focus();
          }}
      {...rest}
      class={cn('w-max', className)}
    >
      {#if showEditItem}
        <ST_ActionMenuItem
          icon={renderComponent(options.icons.EditIcon, {})}
          label={options.localization.edit}
          onclick={handleEdit}
        />
      {/if}
      {#each rowActionMenuItems as item, index (index)}
        <ST_Render value={item} />
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Root>
{/if}
