import { useMemo } from 'react';
import {
  type DropdownOption,
  type ST_CoreTableInstance,
  type ST_Header,
  type ST_RowData,
} from '@/components/ui-radix/shadcn-table/types';
import { getColumnFilterInfo } from '@/components/ui-radix/shadcn-table/shared/utils/column.utils';

export const useDropdownOptions = <TData extends ST_RowData>({
  header,
  table,
}: {
  header: ST_Header<TData>;
  table: ST_CoreTableInstance<TData>;
}): DropdownOption[] | undefined => {
  const { column } = header;
  const { columnDef } = column;
  const {
    facetedUniqueValues,
    isAutocompleteFilter,
    isMultiSelectFilter,
    isSelectFilter,
  } = getColumnFilterInfo({ header, table });

  return useMemo<DropdownOption[] | undefined>(
    () =>
      columnDef.filterSelectOptions ??
      ((isSelectFilter || isMultiSelectFilter || isAutocompleteFilter) &&
      facetedUniqueValues
        ? Array.from(facetedUniqueValues.keys())
            .filter((value) => value !== null && value !== undefined)
            .sort((a, b) => a.localeCompare(b))
        : undefined),
    [
      columnDef.filterSelectOptions,
      facetedUniqueValues,
      isAutocompleteFilter,
      isMultiSelectFilter,
      isSelectFilter,
    ],
  );
};
