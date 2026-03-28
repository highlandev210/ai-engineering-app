<script lang="ts">
  import type { DefinitionBlock } from '../../content/schema';
  let { block }: { block: DefinitionBlock } = $props();
</script>

<aside class="def">
  <h3>{block.term}</h3>
  <p>{block.body}</p>
  {#if block.formula}<p class="formula">{block.formula}</p>{/if}
</aside>

<style>
  .def { margin: 30px 0 0; padding: 20px 22px 18px; background: var(--pale); }
  h3 { margin: 0; font-size: 20px; }
  p { margin: 8px 0 0; }
  .formula { font-size: 20px; font-weight: 700; line-height: 1.4; }
</style>
