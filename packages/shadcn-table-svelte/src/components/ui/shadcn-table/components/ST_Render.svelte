<script lang="ts">
  import { FlexRender } from '@tanstack/svelte-table';
  import { type ST_Renderable } from '@/components/ui/shadcn-table/types';

  let { value }: { value: ST_Renderable } = $props();
</script>

{#if typeof value === 'string' || typeof value === 'number'}
  {value}
{:else if value != null && typeof value === 'object'}
  <FlexRender content={() => value} context={{} as never} />
{/if}
