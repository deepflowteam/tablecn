<script lang="ts" module>
  import {
    type ST_RowData,
    type ST_TableInstance,
  } from '@/components/ui/shadcn-table/types';
  import {
    escapeForScript,
    type ST_StoredView,
  } from '@/components/ui/shadcn-table/shared/utils/viewSettingsStorage.utils';

  /** Marks the table root while a stored view waits for hydration. */
  export const ST_VIEW_PENDING_ATTR = 'data-st-view-pending';

  /** The view a stock render shows, in the stored form. */
  export const getST_DefaultStoredView = <TData extends ST_RowData>(
    table: ST_TableInstance<TData>,
  ): ST_StoredView => {
    const {
      columnOrder,
      columnPinning,
      columnVisibility,
      density,
      viewSettings,
    } = table.initialState;
    return {
      columnOrder,
      columnPinning,
      columnVisibility,
      density,
      viewSettings,
    };
  };
</script>

<script lang="ts" generics="TData extends ST_RowData">
  /**
   * The inline script that marks the table root `data-st-view-pending` and
   * `aria-busy` before first paint when storage holds a view for `storageKey`
   * that differs from the defaults. It runs from the server HTML only: a
   * script the client inserts as markup never runs.
   */
  let {
    storageKey,
    table,
  }: { storageKey: string; table: ST_TableInstance<TData> } = $props();

  const html = $derived.by(() => {
    const key = escapeForScript(JSON.stringify(storageKey));
    const defaults = escapeForScript(
      JSON.stringify(JSON.stringify(getST_DefaultStoredView(table))),
    );
    const { nonce } = table.options;
    const nonceAttr = nonce
      ? ` nonce="${nonce.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`
      : '';
    const script = `try{var s=window.localStorage.getItem(${key});if(s!==null&&s!==${defaults}){var r=document.currentScript.parentElement;r.setAttribute(${JSON.stringify(ST_VIEW_PENDING_ATTR)},'');r.setAttribute('aria-busy','true')}}catch(e){}`;
    return `<script${nonceAttr}>${script}</${'script'}>`;
  });
</script>

<!-- eslint-disable-next-line svelte/no-at-html-tags -- the script text is built here from JSON escaped for a script element -->
{@html html}
