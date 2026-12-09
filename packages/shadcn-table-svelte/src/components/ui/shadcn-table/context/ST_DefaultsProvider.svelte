<!--
  @component
  Sets defaults for every table created below it: `createShadcnTable` merges
  `ST_Default_Icons`, then the provider's `icons`, then the table's own `icons`
  option. A nested provider merges over its parent.
-->
<script lang="ts">
  import { type Snippet } from 'svelte';
  import { type ST_Defaults } from '@/components/ui/shadcn-table/types';
  import {
    getST_Defaults,
    setST_Defaults,
  } from '@/components/ui/shadcn-table/context/ST_DefaultsContext';

  let { children, icons }: ST_Defaults & { children: Snippet } = $props();

  const parent = getST_Defaults();
  // A getter, so a table follows the props as they change.
  setST_Defaults({
    get icons() {
      return icons ? { ...parent.icons, ...icons } : parent.icons;
    },
  });
</script>

{@render children()}
