import {
  type ST_InternalFilterOption,
  type ST_Localization,
} from '@/components/ui-radix/shadcn-table/types';

export const stFilterOptions = (
  localization: ST_Localization,
): ST_InternalFilterOption[] => [
  {
    divider: false,
    label: localization.filterFuzzy,
    option: 'fuzzy',
    symbol: '≈',
  },
  {
    divider: false,
    label: localization.filterContains,
    option: 'contains',
    symbol: '*',
  },
  {
    divider: false,
    label: localization.filterStartsWith,
    option: 'startsWith',
    symbol: 'a',
  },
  {
    divider: true,
    label: localization.filterEndsWith,
    option: 'endsWith',
    symbol: 'z',
  },
  {
    divider: false,
    label: localization.filterEquals,
    option: 'equals',
    symbol: '=',
  },
  {
    divider: true,
    label: localization.filterNotEquals,
    option: 'notEquals',
    symbol: '≠',
  },
  {
    divider: false,
    label: localization.filterBetween,
    option: 'between',
    symbol: '⇿',
  },
  {
    divider: true,
    label: localization.filterBetweenInclusive,
    option: 'betweenInclusive',
    symbol: '⬌',
  },
  {
    divider: false,
    label: localization.filterGreaterThan,
    option: 'greaterThan',
    symbol: '>',
  },
  {
    divider: false,
    label: localization.filterGreaterThanOrEqualTo,
    option: 'greaterThanOrEqualTo',
    symbol: '≥',
  },
  {
    divider: false,
    label: localization.filterLessThan,
    option: 'lessThan',
    symbol: '<',
  },
  {
    divider: true,
    label: localization.filterLessThanOrEqualTo,
    option: 'lessThanOrEqualTo',
    symbol: '≤',
  },
  {
    divider: false,
    label: localization.filterEmpty,
    option: 'empty',
    symbol: '∅',
  },
  {
    divider: false,
    label: localization.filterNotEmpty,
    option: 'notEmpty',
    symbol: '!∅',
  },
  {
    divider: false,
    label: localization.filterArrIncludesSome,
    option: 'arrIncludesSome',
    symbol: '∪',
  },
  {
    divider: false,
    label: localization.filterArrIncludesAll,
    option: 'arrIncludesAll',
    symbol: '∩',
  },
  {
    divider: false,
    label: localization.filterArrIncludesNone,
    option: 'arrIncludesNone',
    symbol: '∉',
  },
];

/** The modes `stFilterOptions` offers a `multi-select` column only. */
export const ST_MULTI_SELECT_FILTER_MODES: readonly string[] = [
  'arrIncludesSome',
  'arrIncludesAll',
  'arrIncludesNone',
];

/**
 * True when the mode belongs in the column's list: the array modes for a
 * `multi-select` column only.
 */
export const isFilterModeForVariant = (
  option: string,
  filterVariant: string | undefined,
) =>
  filterVariant === 'multi-select' ||
  !ST_MULTI_SELECT_FILTER_MODES.includes(option);
