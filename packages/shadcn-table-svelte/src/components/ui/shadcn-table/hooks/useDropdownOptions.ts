import {
  type DropdownOption,
  type ST_CoreTableInstance,
  type ST_Header,
  type ST_RowData,
} from '@/components/ui/shadcn-table/types';
import { getColumnFilterInfo } from '@/components/ui/shadcn-table/shared/utils/column.utils';

/**
 * The options a select, multi-select or autocomplete filter offers: the
 * column's `filterSelectOptions`, else its faceted unique values. Reads table
 * state, so call it inside a `$derived`.
 */
export const useDropdownOptions = <TData extends ST_RowData>({
  header,
  table,
}: {
  header: ST_Header<TData>;
  table: ST_CoreTableInstance<TData>;
}): DropdownOption[] | undefined => {
  const { columnDef } = header.column;
  const {
    facetedUniqueValues,
    isAutocompleteFilter,
    isMultiSelectFilter,
    isSelectFilter,
  } = getColumnFilterInfo({ header, table });

  return (
    columnDef.filterSelectOptions ??
    ((isSelectFilter || isMultiSelectFilter || isAutocompleteFilter) &&
    facetedUniqueValues
      ? Array.from(facetedUniqueValues.keys())
          .filter((value) => value !== null && value !== undefined)
          .sort((a, b) => a.localeCompare(b))
      : undefined)
  );
};
