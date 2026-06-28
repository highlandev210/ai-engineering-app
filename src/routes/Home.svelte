<script lang="ts">
  import { progress } from '../lib/progress';
  import MapHome from './MapHome.svelte';
  import Welcome from './Welcome.svelte';

  const { start, lastRead, completed } = progress;
  const returning = $derived(!!$start || !!$lastRead || $completed.size > 0);
</script>

{#if returning}<MapHome />{:else}<Welcome />{/if}
