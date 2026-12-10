# shadcn-table-svelte

The table of `packages/shadcn-table` for Svelte 5, on shadcn-svelte (bits-ui),
`@tanstack/svelte-table` 9 and `@tanstack/svelte-virtual`. It follows the radix
tree: the same options, state, defaults, localization keys and icons.

It installs with the shadcn-svelte CLI from the registry in `r/`, served by
GitHub from this fork's `master`. The package is not published to npm (it stays
`private`) and is not part of the docs app, Storybook or the turbo tasks.

## Install

The app needs Svelte 5, TypeScript and Tailwind CSS 4, initialized for
shadcn-svelte:

```sh
npx sv create my-app    # SvelteKit: pick TypeScript and the tailwindcss add-on
cd my-app
npx shadcn-svelte@latest init
```

A Vite app without SvelteKit first gets the `$lib` alias of the
[shadcn-svelte Vite guide](https://shadcn-svelte.com/docs/installation/vite)
(`paths` in `tsconfig.json` and `tsconfig.app.json`, `resolve.alias` in
`vite.config.ts`).

Then add the table:

```sh
npx shadcn-svelte@latest add https://raw.githubusercontent.com/deepflowteam/tablecn/master/packages/shadcn-table-svelte/r/tablecn.json
```

It writes the table to `<components alias>/tablecn/` and the date picker its
date filters use to `<components alias>/tablecn/date-picker/`, adds the
shadcn-svelte parts they import and installs the npm packages
(`@tanstack/svelte-table`, `@tanstack/svelte-store`, `@tanstack/svelte-virtual`,
`@tanstack/match-sorter-utils`, `highlight-words`, `@lucide/svelte`, `bits-ui`,
`@internationalized/date`). The imports are rewritten to the aliases of
`components.json`. For a fixed version, replace `master` in the URL with a
commit SHA.

### Install and update with the sync script

`add` cannot update cleanly: it keeps files removed upstream, and with `-o` it
overwrites your shadcn-svelte parts too. `scripts/tablecn-sync.mjs` installs
and updates without either problem. Copy it into the project once and run it
from the folder that holds `components.json` (the app, or the UI package of a
workspace):

```sh
mkdir -p scripts
curl -fsSL https://raw.githubusercontent.com/deepflowteam/tablecn/master/packages/shadcn-table-svelte/scripts/tablecn-sync.mjs -o scripts/tablecn.mjs
node scripts/tablecn.mjs          # latest master; or bun scripts/tablecn.mjs
node scripts/tablecn.mjs <ref>    # a branch, tag or commit
```

Add it to `package.json` to run it like the other update scripts:

```json
"update:tablecn": "node scripts/tablecn.mjs"
```

In a workspace, the root gets `"update:tablecn": "bun --filter @acme/ui update:tablecn"`
(pnpm: `pnpm --filter @acme/ui update:tablecn`).

The script:

- deletes `<components alias>/tablecn/` and writes it again, so nothing
  removed upstream lingers; keep your own extensions outside that folder,
- writes the installed commit to `tablecn/.version`,
- turns the registry placeholders into the aliases of `components.json`; it
  finds the folder of the components alias through `$lib`, the `imports` map
  of package.json (`#lib/*`, SvelteKit 3) or, for a self reference such as
  `@acme/ui/components`, the `exports` map; `--dir <folder>` overrides it,
- adds only the shadcn-svelte parts you do not have, and the npm packages
  that are missing or installed below the version the table needs (a newer
  one is kept), with the package manager of the nearest lockfile,
- adds `@source "<path>/tablecn/**/*.ts";` to the stylesheet of
  `components.json` once (see App CSS).

### In a monorepo UI package

A workspace UI package such as `@acme/ui`, whose `components.json` aliases name
the package itself (`components: @acme/ui/components`, `ui:
@acme/ui/lib/components/ui`, `utils: @acme/ui/lib/utils`), installs the same
way with the sync script, run in `packages/ui`. The files of the table import
each other by relative path, so any `exports` map works, also one that exposes
only folder indexes (`"./components/*": "./src/lib/components/*/index.ts"`).
An app of the workspace imports the table from its folder index, e.g.
`@acme/ui/components/tablecn`.

The source is checked under `strict` with `noUncheckedIndexedAccess`,
`declaration` and `declarationMap`, so a package tsconfig that sets them
type-checks the installed files clean.

### App CSS

`init` writes the stylesheet. An app set up before needs the shadcn-svelte
layer beside Tailwind, or the parts lose their state variants (`data-checked`,
`data-open` and the like):

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import 'shadcn-svelte/tailwind.css';
```

`src/app.css` is the full example, with the theme tokens the parts read.

Tailwind 4 must also scan the `.ts` files of `tablecn/`: many class strings
live there, not in the `.svelte` files. A UI package whose Tailwind only sees
`.svelte` files adds a source in its stylesheet, relative to it:

```css
@source '../lib/components/tablecn/**/*.ts';
```

Without it those classes are missing; for one, the overlay of a locked cell
loses `after:pointer-events-none` and, invisible, blocks the group expand
button.

## Usage

Import the table by the full path of its index, as the shadcn-svelte parts do:
`$lib/components/tablecn/index.js`, or `#lib/...` in a SvelteKit 3 app,
which reaches `src/lib` through the `imports` of `package.json` and resolves no
folder or extension.

```svelte
<script lang="ts">
  import {
    createShadcnTable,
    ShadcnTable,
    type ST_ColumnDef,
  } from '$lib/components/tablecn/index.js';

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
- A slice in `state` is controlled, as in React: the table shows the caller's
  value and hands every change to `on<Slice>Change`, which writes it back.
  Whether a slice is controlled is fixed when the table is created, so a
  controlled slice is in `state` from the start.

  ```ts
  import { functionalUpdate } from '@tanstack/svelte-table';

  let pagination = $state.raw({ pageIndex: 0, pageSize: 10 });

  const table = createShadcnTable({
    columns,
    data,
    onPaginationChange: (updater) => {
      pagination = functionalUpdate(updater, pagination);
    },
    state: {
      get pagination() {
        return pagination;
      },
    },
  });
  ```
- State is read from `table.atoms.<slice>.get()`, which is reactive in a
  template, a `$derived` and an `$effect`.
- `getSTContext()` returns the table of the nearest `ShadcnTable`.

## Features

| Area       | Features                                                                                                                                                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout     | top and bottom toolbars, table head and footer, sticky header and footer, semantic and grid layout, full screen, density, grid lines, striped rows, wrap text, caption, loading overlay, progress bars, skeleton rows, scroll buttons                                                    |
| Columns    | sorting and multi sort, sort popover, column actions menu, show and hide, pinning, resizing, ordering by drag, grouping by a drop on the toolbar drop zone, column icons, footers, column virtualization                                                                                |
| Filters    | global filter with ranked results, column filters in `subheader`, `popover` and `chips` mode, filter modes, variants text, select, multi-select, autocomplete, range, range-slider, checkbox, date, datetime, time and their ranges, faceted values, match highlighting                  |
| Rows       | selection (checkbox, radio, select all, Shift range), numbers, expanding, sub rows, detail panel, grouping and aggregation, pinning (sticky, top, bottom, by selection), row actions, cell actions, click to copy, overflow tooltip, ordering and dragging by handle, row virtualization |
| Editing    | `cell`, `row`, `table`, `modal` and `custom` edit display modes, creating a row in `row` and `modal` mode, validation errors                                                                                                                                                             |
| Pagination | `pages`, `compact` and `custom` display, rows per page, top and bottom position                                                                                                                                                                                                          |
| View       | view settings menu with pins, stored view (`persistViewSettings`), `resetST_View`                                                                                                                                                                                                        |
| Other      | 39 locales, replaceable icons (per table or under `ST_DefaultsProvider`), keyboard shortcuts on cells, touch drag for every drag handle, reduced motion                                                                                                                                  |

Not needed: `createSTTableHook`. `createShadcnTable` merges the call's own
`filterFns`, `sortFns` and `aggregationFns` over the built-in ones itself.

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
| `useST_ColumnVirtualizer(table)`                                                 | `useST_ColumnVirtualizer(table, getScrollElement)`, see below                              |
| `<ST_DefaultsProvider>`, `useST_Defaults()`                                      | `<ST_DefaultsProvider>`, `getST_Defaults()`                                                |

### Virtualization

`enableRowVirtualization` and `enableColumnVirtualization` are read once, when
the table mounts, as in React. `ST_Table` calls `useST_ColumnVirtualizer` with
a getter for the scroll box, since a child's effects run before the parent's
`bind:this` lands. It returns `{ current }`: the virtualizer, with
`virtualColumns`, `virtualPaddingLeft` and `virtualPaddingRight`, reactive
when read in a template or a `$derived`, and `undefined` without column
virtualization. `columnVirtualizerInstanceRef` and `columnVirtualizerOptions`
work as in React.

### Defaults provider

`ST_DefaultsProvider` sets defaults for every table created below it. A table
finds the provider when `createShadcnTable` runs, so the provider sits in a
parent component; later changes of its props reach the table:

```svelte
<ST_DefaultsProvider icons={{ SearchIcon: Telescope }}>
  <PeopleTable />
</ST_DefaultsProvider>
```

The icons merge as in React: `ST_Default_Icons`, then the provider's, then the
table's own `icons` option. A nested provider merges over its parent.

### Filters

- The date, datetime and time variants use `src/components/date-picker`, a
  picker over the browser's own inputs. Date and datetime, single or a range,
  add a calendar popup; time has the inputs only. It installs with the table,
  in `tablecn/date-picker/`.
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
registry.json r/                 the registry, generated (scripts/registry.mjs), committed
```

`pnpm --filter shadcn-table-svelte exec shadcn-svelte add <part>` adds or
refreshes a part.

## The registry

`scripts/registry.mjs` writes `registry.json` from the tree: one
`registry:component` item, `tablecn`, of every file below
`src/components/ui/shadcn-table/` (installed to `tablecn/`) and
`src/components/date-picker/` (installed to `tablecn/date-picker/`), so a new
file needs no edit there. The source folders keep their names for
`sync-core`. The dependencies come from the imports: an npm package at the
spec of `package.json`, a part by its name. `shadcn-svelte registry build` then
writes `r/`, and the script rewrites each local import in `r/` (never in the
source): a file of the item to its installed path below the components alias,
any other to its alias, both as the full path of the file with `.js` for `.ts`,
as the parts import, because a SvelteKit 3 `#lib` import resolves no folder or
extension.

A change to the table or the date picker is committed with its
`registry:build` output; `registry:check` fails otherwise.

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
pnpm --filter shadcn-table-svelte demo            # demo page on http://localhost:5340
pnpm --filter shadcn-table-svelte check           # svelte-check, warnings fail
pnpm --filter shadcn-table-svelte test            # browser tests
pnpm --filter shadcn-table-svelte registry:build  # registry.json and r/ from the tree
pnpm --filter shadcn-table-svelte registry:check  # exit 1 when registry.json or r/ is stale
pnpm --filter shadcn-table-svelte install-e2e     # install into new apps, see below
pnpm test svelte                                  # check, test and registry:check
```

`install-e2e [sveltekit|vite|monorepo] [--ui <dir>] [--keep]` builds the
registry into a temp folder, serves it on a local port and, for a new SvelteKit
app (`sv create`) and a new Vite app (`create-vite`, `$lib` alias), both in the
OS temp folder, runs `shadcn-svelte init`, `add` of the table, a page with
three rows, `svelte-check` and `vite build`; the SvelteKit page must also
render the rows on the server. `monorepo` (bun) copies the workspace UI package
`--ui <dir>` (config, `scripts/`, utils, hooks, stylesheet, existing parts,
the workspace packages it depends on and `bun.lock`; the package itself is
only read) into a temp workspace, runs `add:ui` with `n` to every overwrite
question, `postui:add` and `svelte-check`, and fails when an existing part
changed or the installed item has an error. It needs the network (npm, the
shadcn-svelte registry).
