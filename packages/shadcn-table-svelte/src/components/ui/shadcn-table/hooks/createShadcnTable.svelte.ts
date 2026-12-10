import { onDestroy, untrack } from 'svelte';
import { type Atom, createAtom } from '@tanstack/svelte-store';
import {
  constructAggregationFn,
  createTable,
  getInitialTableState,
  tableFeatures,
  type TableOptions,
  type TableState,
} from '@tanstack/svelte-table';
import {
  type ST_ColumnDef,
  type ST_DefinedTableOptions,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_SortingState,
  type ST_StatefulTableOptions,
  type ST_TableInstance,
  type ST_TableOptions,
  type ST_TableState,
} from '@/components/ui/shadcn-table/types';
import {
  type ST_Features,
  stFeatures,
} from '@/components/ui/shadcn-table/features/stFeatures';
import { getST_Defaults } from '@/components/ui/shadcn-table/context/ST_DefaultsContext';
import { ST_DEFAULT_VIEW_SETTINGS } from '@/components/ui/shadcn-table/features/stViewSettingsFeature';
import { ST_AggregationFns } from '@/components/ui/shadcn-table/shared/fns/aggregationFns';
import { ST_FilterFns } from '@/components/ui/shadcn-table/shared/fns/filterFns';
import { ST_SortFns } from '@/components/ui/shadcn-table/shared/fns/sortFns';
import {
  getAllLeafColumnDefs,
  getColumnId,
  getDefaultColumnFilterFn,
  prepareColumns,
} from '@/components/ui/shadcn-table/shared/utils/column.utils';
import {
  getDefaultColumnOrderIds,
  showRowActionsColumn,
  showRowDragColumn,
  showRowExpandColumn,
  showRowNumbersColumn,
  showRowPinningColumn,
  showRowSelectionColumn,
  showRowSpacerColumn,
} from '@/components/ui/shadcn-table/shared/utils/displayColumn.utils';
import { getCanRankRows } from '@/components/ui/shadcn-table/shared/utils/row.utils';
import { getST_RowActionsColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowActionsColumnDef';
import { getST_RowDragColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowDragColumnDef';
import { getST_RowExpandColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowExpandColumnDef';
import { getST_RowNumbersColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowNumbersColumnDef';
import { getST_RowPinningColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowPinningColumnDef';
import { getST_RowSelectColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowSelectColumnDef';
import { getST_RowSpacerColumnDef } from '@/components/ui/shadcn-table/hooks/display-columns/getST_RowSpacerColumnDef';
import { getST_TableOptions } from '@/components/ui/shadcn-table/hooks/getST_TableOptions';
import { useST_ViewPersistence } from '@/components/ui/shadcn-table/hooks/useST_ViewPersistence.svelte';

/** The state slices the column transforms read before the table exists. */
const ST_TRANSFORM_SLICES = [
  'columnFilterFns',
  'creatingRow',
  'globalFilterFn',
  'grouping',
  'isLoading',
  'pagination',
  'showSkeletons',
  'viewSettings',
] as const;

type ST_TransformSlice = (typeof ST_TRANSFORM_SLICES)[number];

type ST_TransformAtoms = {
  [K in ST_TransformSlice]: Atom<TableState<ST_Features>[K]>;
};

let tableCount = 0;

/**
 * The adapter keeps the options in a `$state`, which hands the table a new
 * deep proxy of a plain `data` array on every option change. `$state` leaves
 * an array subclass alone, so the rows keep the caller's objects:
 * `row.original === data[i]`, before and after a reorder.
 */
class ST_RawData<TData> extends Array<TData> {}

/** One feature set per table: the call's own fn registries go over the built-ins. */
const createFeatures = <TData extends ST_RowData>({
  aggregationFns = {},
  filterFns,
  sortFns,
}: ST_DefinedTableOptions<TData>): ST_Features =>
  tableFeatures({
    ...stFeatures,
    filterFns: { ...ST_FilterFns, ...filterFns },
    sortFns: { ...ST_SortFns, ...sortFns },
    aggregationFns: {
      ...ST_AggregationFns,
      ...Object.fromEntries(
        Object.entries(aggregationFns).map(([name, aggregationFn]) => [
          name,
          typeof aggregationFn === 'function'
            ? constructAggregationFn({ aggregate: aggregationFn })
            : aggregationFn,
        ]),
      ),
    },
  });

const createInitialState = <TData extends ST_RowData>(
  options: ST_DefinedTableOptions<TData>,
): Partial<ST_TableState<TData>> => {
  const initialState: Partial<ST_TableState<TData>> = {
    ...options.initialState,
  };
  initialState.columnFilterFns = Object.assign(
    {},
    ...getAllLeafColumnDefs(
      options.columns as ST_ColumnDef<
        TData,
        unknown,
        ST_NeutralPartPropTypes
      >[],
    ).map((col) => ({
      [getColumnId(col)]:
        col.filterFn instanceof Function
          ? (col.filterFn.name ?? 'custom')
          : (col.filterFn ??
            initialState.columnFilterFns?.[getColumnId(col)] ??
            getDefaultColumnFilterFn(col)),
    })),
  );
  initialState.columnOrder =
    initialState.columnOrder ??
    getDefaultColumnOrderIds({
      ...options,
      state: { ...initialState, ...options.state },
    } as ST_StatefulTableOptions<TData>);
  initialState.globalFilterFn = options.globalFilterFn ?? 'fuzzy';
  initialState.viewSettings = {
    ...ST_DEFAULT_VIEW_SETTINGS,
    rowNumbers: !!options.enableRowNumbers,
    stickyHeader: !!options.enableStickyHeader,
    ...initialState.viewSettings,
  };
  // The row actions column sits last and pinned to the end by default, unless
  // the caller gives a pinning of its own.
  if (
    options.enableRowActions &&
    options.positionActionsColumn === 'last' &&
    options.enableColumnPinning &&
    !initialState.columnPinning &&
    !options.state?.columnPinning
  ) {
    initialState.columnPinning = { end: ['st-row-actions'], start: [] };
  }
  // A partial `columnPinning` is spread over the defaults without filling the
  // other side, so `{ start: [...] }` alone would read `end` as undefined.
  if (initialState.columnPinning) {
    initialState.columnPinning = {
      end: initialState.columnPinning.end ?? [],
      start: initialState.columnPinning.start ?? [],
    };
  }
  return initialState;
};

/**
 * Creates the table. Call it during component init: the options are read
 * through getters, so `get data() { return data; }` keeps the table in sync
 * with a `$state`.
 */
export function createShadcnTable<TData extends ST_RowData>(
  tableOptions: ST_TableOptions<TData>,
): ST_TableInstance<TData> {
  const id = `st-${++tableCount}`;
  const defaults = getST_Defaults();
  const defined = $derived(
    getST_TableOptions(tableOptions, { defaults, generatedId: id }),
  );
  const mountOptions = untrack(() => defined);

  const features = createFeatures(mountOptions);
  const initialState = createInitialState(mountOptions);
  const seed = getInitialTableState(
    stFeatures,
    initialState as Partial<TableState<ST_Features>>,
  );

  // A Store atom is not rune-aware by itself (only the table's readonly atoms
  // are), so a version rune per slice follows the transform atoms: a
  // `$derived` that reads one through `read` re-runs when it changes. One per
  // slice, so a page change does not rebuild the column defs.
  // Fixed at mount: a slice the caller controls through `atoms` or `state`
  // gets no own atom, since core reads an atom before `state`.
  const callerAtoms = mountOptions.atoms ?? {};
  const controlledState = mountOptions.state ?? {};
  const ownedAtoms: Partial<ST_TransformAtoms> = {};
  const transformVersions = $state(
    Object.fromEntries(
      ST_TRANSFORM_SLICES.map((slice) => [slice, 0]),
    ) as Record<ST_TransformSlice, number>,
  );
  for (const slice of ST_TRANSFORM_SLICES) {
    if (!callerAtoms[slice] && !Object.hasOwn(controlledState, slice)) {
      (ownedAtoms as Record<string, unknown>)[slice] = createAtom(seed[slice]);
    }
    const atom = (callerAtoms[slice] ?? ownedAtoms[slice]) as
      | Atom<unknown>
      | undefined;
    const subscription = atom?.subscribe(() => {
      transformVersions[slice] += 1;
    });
    onDestroy(() => subscription?.unsubscribe());
  }
  /** Undefined for a slice controlled through `state`, which wins below. */
  const read = <K extends ST_TransformSlice>(slice: K) => {
    void transformVersions[slice];
    return (
      (callerAtoms[slice] ?? ownedAtoms[slice]) as
        | ST_TransformAtoms[K]
        | undefined
    )?.get();
  };

  const transformState = $derived({
    ...initialState,
    columnFilterFns: read('columnFilterFns'),
    creatingRow: read('creatingRow'),
    grouping: read('grouping'),
    viewSettings: read('viewSettings'),
    ...defined.state,
  } as ST_TableState<TData>);

  const columns = $derived.by(() => {
    const statefulTableOptions: ST_StatefulTableOptions<TData> = {
      ...defined,
      state: transformState,
    };
    return prepareColumns({
      columnDefs: [
        ...(showRowPinningColumn(statefulTableOptions)
          ? [getST_RowPinningColumnDef(statefulTableOptions)]
          : []),
        ...(showRowDragColumn(statefulTableOptions)
          ? [getST_RowDragColumnDef(statefulTableOptions)]
          : []),
        ...(showRowActionsColumn(statefulTableOptions)
          ? [getST_RowActionsColumnDef(statefulTableOptions)]
          : []),
        ...(showRowExpandColumn(statefulTableOptions)
          ? [getST_RowExpandColumnDef(statefulTableOptions)]
          : []),
        ...(showRowSelectionColumn(statefulTableOptions)
          ? [getST_RowSelectColumnDef(statefulTableOptions)]
          : []),
        ...(showRowNumbersColumn(statefulTableOptions)
          ? [getST_RowNumbersColumnDef(statefulTableOptions)]
          : []),
        ...statefulTableOptions.columns,
        ...(showRowSpacerColumn(statefulTableOptions)
          ? [getST_RowSpacerColumnDef(statefulTableOptions)]
          : []),
      ],
      tableOptions: statefulTableOptions,
    });
  });

  // Two steps, so an option change that keeps `data` keeps the copy and with
  // it the row model.
  const sourceData = $derived(defined.data);
  const rawData = $derived<TData[]>(ST_RawData.from(sourceData));

  const data = $derived.by(() => {
    const isLoading = defined.state?.isLoading ?? read('isLoading');
    const showSkeletons = defined.state?.showSkeletons ?? read('showSkeletons');
    const pageSize = (defined.state?.pagination ?? read('pagination'))
      ?.pageSize;
    return (isLoading || showSkeletons) && !sourceData.length
      ? Array.from({ length: Math.min(pageSize ?? 10, 20) }, () =>
          Object.fromEntries(
            getAllLeafColumnDefs(columns).map((col) => [
              getColumnId(col),
              null,
            ]),
          ),
        )
      : rawData;
  });

  // Every defined option is forwarded through a getter, so the adapter's
  // `$effect.pre` sees option changes; the computed ones override it.
  const options: Record<string, unknown> = {
    features,
    initialState,
    get atoms() {
      return { ...ownedAtoms, ...defined.atoms };
    },
    get columns() {
      return columns;
    },
    get data() {
      return data;
    },
    get globalFilterFn() {
      return defined.state?.globalFilterFn ?? read('globalFilterFn');
    },
  };
  for (const key of Object.keys(mountOptions)) {
    if (key in options) continue;
    Object.defineProperty(options, key, {
      enumerable: true,
      get: () => (defined as Record<string, unknown>)[key],
    });
  }

  const table = createTable(
    options as unknown as TableOptions<ST_Features, TData>,
  ) as unknown as ST_TableInstance<TData>;

  // A filter can leave the page index past the last page. The check runs when
  // the row count or the paging inputs change, not on a page change alone, and
  // `rowCount` counts the rows of a server-side table.
  let lastPageCheck: unknown[] | null = null;
  $effect(() => {
    const totalRowCount =
      table.options.rowCount ?? table.getPrePaginatedRowModel().rows.length;
    const { enablePagination } = table.options;
    const isLoading = table.atoms.isLoading.get();
    const showSkeletons = table.atoms.showSkeletons.get();
    untrack(() => {
      const inputs = [
        totalRowCount,
        enablePagination,
        isLoading,
        showSkeletons,
      ];
      if (lastPageCheck?.every((input, i) => input === inputs[i])) return;
      lastPageCheck = inputs;
      if (!enablePagination || isLoading || showSkeletons) return;
      const { pageIndex, pageSize } = table.atoms.pagination.get();
      const totalPages =
        totalRowCount > 0 ? Math.ceil(totalRowCount / pageSize) : 1;
      if (pageIndex < 0 || pageIndex >= totalPages) {
        table.setPageIndex(totalPages - 1);
      }
    });
  });

  // A display column that comes or goes (grouping, the row numbers setting)
  // changes the column count; the order then starts over from the default.
  $effect(() => {
    const totalColumnCount = columns.length;
    untrack(() => {
      if (totalColumnCount === table.atoms.columnOrder.get().length) return;
      table.setColumnOrder(
        getDefaultColumnOrderIds({
          ...defined,
          state: {
            columnOrder: table.atoms.columnOrder.get(),
            creatingRow: table.atoms.creatingRow.get(),
            grouping: table.atoms.grouping.get(),
            viewSettings: table.atoms.viewSettings.get(),
          },
        } as ST_StatefulTableOptions<TData>),
      );
    });
  });

  // A ranked global search shows the best match first, so it clears the sort
  // while it runs and gives the sort back when the search is cleared.
  $effect(() =>
    untrack(() => {
      let appliedSort: ST_SortingState = table.atoms.sorting.get();
      const sortingSubscription = table.atoms.sorting.subscribe((sorting) => {
        if (sorting.length) appliedSort = sorting;
      });
      const applyRanking = (globalFilter: unknown) => {
        if (!getCanRankRows(table)) return;
        if (globalFilter) table.setSorting([]);
        else table.setSorting(() => appliedSort || []);
      };
      let previousGlobalFilter: unknown = table.atoms.globalFilter.get();
      applyRanking(previousGlobalFilter);
      // The atom notifies for an unchanged `undefined` value too, which would
      // restore a sort the user just cleared.
      const globalFilterSubscription = table.atoms.globalFilter.subscribe(
        (globalFilter) => {
          if (Object.is(previousGlobalFilter, globalFilter)) return;
          previousGlobalFilter = globalFilter;
          applyRanking(globalFilter);
        },
      );
      return () => {
        sortingSubscription.unsubscribe();
        globalFilterSubscription.unsubscribe();
      };
    }),
  );

  // Under `rowPinningDisplayMode: 'select-*'` every row whose selection
  // changed is pinned or unpinned, whatever changed it (a click, a Shift
  // range, select all, controlled state or the table APIs).
  let previousSelection = untrack(() => table.atoms.rowSelection.get());
  $effect(() => {
    const rowSelection = table.atoms.rowSelection.get();
    untrack(() => {
      const changedRowIds = new Set(
        [
          ...Object.keys(previousSelection),
          ...Object.keys(rowSelection),
        ].filter(
          (rowId) => !!previousSelection[rowId] !== !!rowSelection[rowId],
        ),
      );
      previousSelection = rowSelection;
      const { enableRowPinning, rowPinningDisplayMode } = table.options;
      if (
        !changedRowIds.size ||
        !enableRowPinning ||
        !rowPinningDisplayMode?.includes('select')
      ) {
        return;
      }
      const isUnchanged = (rowId: string) => !changedRowIds.has(rowId);
      const selectedRowIds = [...changedRowIds].filter(
        (rowId) => rowSelection[rowId],
      );
      // Rows pinned together (a Shift range, select all) keep the row model
      // order, whatever order the selection lists them in.
      if (selectedRowIds.length > 1) {
        const positions = new Map(
          table
            .getPrePaginatedRowModel()
            .flatRows.map((row, index) => [row.id, index]),
        );
        const position = (rowId: string) =>
          positions.get(rowId) ?? positions.size;
        selectedRowIds.sort((a, b) => position(a) - position(b));
      }
      table.setRowPinning(({ bottom = [], top = [] }) =>
        rowPinningDisplayMode.includes('bottom')
          ? {
              bottom: [...bottom.filter(isUnchanged), ...selectedRowIds],
              top: top.filter(isUnchanged),
            }
          : {
              bottom: bottom.filter(isUnchanged),
              top: [...top.filter(isUnchanged), ...selectedRowIds],
            },
      );
    });
  });

  // Full screen pins the body to the viewport height, and leaving it restores
  // the height and the scroll position the page had.
  $effect(() => {
    const isFullScreen = table.atoms.isFullScreen.get();
    if (!isFullScreen) return;
    const initialBodyHeight = document.body.style.height;
    const previousTop = document.body.getBoundingClientRect().top;
    document.body.style.height = '100dvh';
    return () => {
      document.body.style.height = initialBodyHeight;
      if (previousTop) {
        window.scrollTo({ behavior: 'instant', top: -1 * previousTop });
      }
    };
  });

  useST_ViewPersistence(table);

  return table;
}
