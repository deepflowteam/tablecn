<script lang="ts">
  import Telescope from '@lucide/svelte/icons/telescope';
  import Binoculars from '@lucide/svelte/icons/binoculars';
  import { ST_DefaultsProvider } from '@/components/ui/shadcn-table';
  import DefaultsTable from './DefaultsTable.svelte';
</script>

<!-- The provider swaps the search icon of every table below it; the second
     table's own `icons` option wins over the provider. -->
<ST_DefaultsProvider icons={{ SearchIcon: Telescope }}>
  <div class="flex flex-col gap-4">
    <DefaultsTable label="Provider icon" />
    <DefaultsTable icons={{ SearchIcon: Binoculars }} label="Own icon" />
  </div>
</ST_DefaultsProvider>
