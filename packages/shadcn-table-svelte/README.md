# shadcn-table-svelte

The table of `packages/shadcn-table` for Svelte 5, on shadcn-svelte (bits-ui),
`@tanstack/svelte-table` 9 and `@tanstack/svelte-virtual`. It follows the radix
tree: the same options, state, defaults, localization keys and icons.

The package is private. It is not part of the registry, the docs app,
Storybook, the turbo tasks or `pnpm test`.

## Usage

```svelte
<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '@/components/ui/shadcn-table';

  type Person = { city: string; firstName: string };

  const columns: ST_ColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
  ];

  let people = $state.raw<Person[]>([]);

  const table = createShadcnTable({
    columns,
    get data() {
      return people;
    },
    enableRowSelection: true,
  });
</script>

<ShadcnTable {table} />
```

- Call `createShadcnTable` during component init. An option that changes is
  passed as a getter (`get data() { return people; }`), also inside `state`.
- State is read from `table.atoms.<slice>.get()`, which is reactive in a
  template, a `$derived` and an `$effect`.
- `getSTContext()` returns the table of the nearest `ShadcnTable`.

### App CSS

The app stylesheet needs the shadcn-svelte layer beside Tailwind, or the parts
lose their state variants (`data-checked`, `data-open` and the like):

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import 'shadcn-svelte/tailwind.css';
```

`src/app.css` is the full example, with the theme tokens the parts read.

## Features

| Area       | Features                                                                                                                                                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout     | top and bottom toolbars, table head and footer, sticky header and footer, semantic and grid layout, full screen, density, grid lines, striped rows, wrap text, caption, loading overlay, progress bars, skeleton rows, scroll buttons                                                    |
| Columns    | sorting and multi sort, sort popover, column actions menu, show and hide, pinning, resizing, ordering by drag, grouping by a drop on the toolbar drop zone, column icons, footers                                                                                                        |
| Filters    | global filter with ranked results, column filters in `subheader`, `popover` and `chips` mode, filter modes, variants text, select, multi-select, autocomplete, range, range-slider, checkbox, date, datetime, time and their ranges, faceted values, match highlighting                  |
| Rows       | selection (checkbox, radio, select all, Shift range), numbers, expanding, sub rows, detail panel, grouping and aggregation, pinning (sticky, top, bottom, by selection), row actions, cell actions, click to copy, overflow tooltip, ordering and dragging by handle, row virtualization |
| Editing    | `cell`, `row`, `table`, `modal` and `custom` edit display modes, creating a row in `row` and `modal` mode, validation errors                                                                                                                                                             |
| Pagination | `pages`, `compact` and `custom` display, rows per page, top and bottom position                                                                                                                                                                                                          |
| View       | view settings menu with pins, stored view (`persistViewSettings`), `resetST_View`                                                                                                                                                                                                        |
| Other      | 39 locales, replaceable icons, keyboard shortcuts on cells, touch drag for every drag handle, reduced motion                                                                                                                                                                             |

Not ported: column virtualization (`enableColumnVirtualization`), the
`ST_DefaultsProvider` icon defaults and `createSTTableHook`.

## Differences from the React API

### Render slots

A slot (`Cell`, `Header`, `Footer`, `Edit`, `renderDetailPanel`,
`renderTopToolbarCustomActions`, `renderRowActionMenuItems` and the other
`render*` options) returns an `ST_Renderable`: text, a number, or the result
of `renderSnippet` or `renderComponent` from `@tanstack/svelte-table`. A bare
snippet is not accepted, because a slot that takes a value or a function could
not tell the two apart.

```svelte
<script lang="ts">
  import { renderComponent, renderSnippet } from '@tanstack/svelte-table';

  const columns = [
    {
      accessorKey: 'salary',
      Cell: ({ cell }) => renderSnippet(money, cell.getValue<number>()),
      header: 'Salary',
    },
  ];
</script>

{#snippet money(value: number)}
  <span class="tabular-nums">${value.toLocaleString('en-US')}</span>
{/snippet}
```

`ST_Render` renders a slot value in a component of your own:
`<ST_Render value={...} />`.

### Triggers are snippets

There is no `asChild`. A component that wraps a trigger takes a snippet and
hands it the props to spread on one element:

```svelte
<ST_ShowHideColumnsMenu {table}>
  {#snippet trigger(props)}
    <Button {...props}>Columns</Button>
  {/snippet}
</ST_ShowHideColumnsMenu>

<ST_Tooltip title="Refresh">
  {#snippet children(props)}
    <Button {...props} onclick={refresh}>Refresh</Button>
  {/snippet}
</ST_Tooltip>
```

`ST_TooltipButton` is the short form for an icon button with a tooltip, also as
a menu or popover trigger.

### Prop bags

The `st*Props` options take Svelte attributes (`svelte/elements`), not React
props:

- `class`, not `className`; `style` is a string.
- Event handlers are the lower case DOM names with the native event:
  `onclick`, `onkeydown`, `onblur`, `ondragend`.
- `children` is a snippet.
- `ref` does not exist. The table keeps its nodes in `table.refs` as
  `{ current }` objects (`table.refs.tableContainerRef.current`).

### Components take the table

Most components take `table` (or `column`, `row`, `cell`, `header`) as a prop,
so they also work outside `ShadcnTable`. Menu items and the grab handle read
the table from the context.

### Hooks

| React                                                                            | Svelte                                                                                     |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `useShadcnTable(options)`                                                        | `createShadcnTable(options)`                                                               |
| `useSTContext()`                                                                 | `getSTContext()`                                                                           |
| `useST_Rows(table)`                                                              | `getST_Rows(table)`                                                                        |
| `useST_ViewPersistence`, `useST_Effects`, `useST_FullScreenContainer`            | built into `createShadcnTable` and `ST_TableLayout`                                        |
| `useST_ColumnFlip`, `useST_DragAutoScroll`, `useST_RowFlip`, `useST_TouchDrag`   | same names, called during component init                                                   |
| `useST_MediaQuery`, `useST_ComposedRef`, `useST_MenuAnchor`, `useST_PopupResize` | not needed: `MediaQuery` from `svelte/reactivity`, attachments, the bits-ui `customAnchor` |

### Filters

- The date, datetime and time variants use `src/components/date-picker`, a
  picker over the browser's own inputs. Date and datetime, single or a range,
  add a calendar popup; time has the inputs only. Copy the folder with the
  table.
- A typed date applies on Enter, on blur or when the popup closes, not on
  every keystroke: a date input holds a valid value after each digit.
- The autocomplete variant is a bits-ui combobox. The typed text filters
  while you type, the list highlights the first match and Enter picks the
  highlighted option.
- `stFilterTextFieldProps`, `stFilterAutocompleteProps`,
  `stFilterDatePickerProps` and the like take the attributes of the Svelte
  part they reach.

### Editing

- `stEditTextFieldProps` handlers are `onblur`, `onchange`, `oninput` and
  `onkeydown` with the native event; read the value from
  `event.currentTarget.value`.
- The select edit variant has no input of its own: its `onchange` and `onblur`
  get an event whose `target` is `{ name, value }`.
- `onEditingRowSave`, `onEditingRowCancel`, `onCreatingRowSave` and
  `onCreatingRowCancel` keep their names and arguments.

### Dragging

- Rows keep the objects of `data`: `row.original === data[i]`. A row drop
  handler can compare by identity, as in React.
- A drag handler is the DOM one: `stRowDragHandleProps: { ondragend }`,
  `stColumnDragHandleProps: { ondragstart }`. A touch drag calls the same
  handlers with the pointer event of that moment.
- Row order is the caller's: reorder `data` in `ondragend` from
  `table.atoms.draggingRow.get()` and `table.atoms.hoveredRow.get()`.

```ts
stRowDragHandleProps: ({ table }) => ({
  ondragend: () => {
    const from = table.atoms.draggingRow.get();
    const to = table.atoms.hoveredRow.get();
    if (!from || to?.index === undefined) return;
    const next = [...people];
    next.splice(to.index, 0, next.splice(from.index, 1)[0]);
    people = next;
  },
}),
```

### Server rendering

The table renders on the server. With `persistViewSettings` the root carries
an inline script (`ST_ViewPendingScript`) that hides the cell text until the
stored view is applied, so the default view never flashes. Pass `nonce` for a
content security policy.

## Structure

```
src/components/ui/<part>/        shadcn-svelte parts, added with the CLI, never edited
src/components/date-picker/      the date picker the date filters use
src/components/ui/shadcn-table/  the table, same layout as the radix tree
  features/ shared/ types.ts     the core, a copy of the radix tree
  components/ hooks/ context/    the Svelte side, one file per React file
src/*.svelte                     the demo page
tests/                           browser tests (vitest, Chromium)
```

`pnpm --filter shadcn-table-svelte exec shadcn-svelte add <part>` adds or
refreshes a part.

## The core copy

`features/`, `shared/` and `types.ts` are the radix files with the adapter
package names swapped. `svelte-diff.json` lists the files adapted by hand
beyond that. After an upstream change:

```sh
pnpm --filter shadcn-table-svelte sync-core          # report, exit 1 when out of date
pnpm --filter shadcn-table-svelte sync-core --write  # rewrite the adapter-only copies
```

A hand-adapted file radix changed is reported with the diff to merge; run
`--write --merged` once it is merged.

## Commands

```sh
pnpm --filter shadcn-table-svelte demo    # demo page on http://localhost:5340
pnpm --filter shadcn-table-svelte check   # svelte-check, warnings fail
pnpm --filter shadcn-table-svelte test    # browser tests
```
