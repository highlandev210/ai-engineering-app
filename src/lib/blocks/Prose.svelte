<script lang="ts">
  import type { ProseBlock } from '../../content/schema';
  let { block }: { block: ProseBlock } = $props();
  // The two sub-headings the lessons use under "Where you'll meet it".
  const HEADINGS = new Set(['In interviews', 'On the job']);
  const paras = $derived(block.text.split('\n').filter((p) => p.trim() !== ''));
</script>

{#each paras as p, i (i)}
  {#if HEADINGS.has(p.trim())}<h3>{p}</h3>{:else}<p>{p}</p>{/if}
{/each}

<style>
  p { margin: 16px 0 0; }
  h3 { margin: 26px 0 0; font-size: 19px; line-height: 1.3; }
  h3 + p { margin-top: 4px; }
</style>
