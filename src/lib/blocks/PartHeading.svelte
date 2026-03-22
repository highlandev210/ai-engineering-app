<script lang="ts">
  import type { PartBlock } from '../../content/schema';
  let { block }: { block: PartBlock } = $props();
</script>

<header class="part" id="part-{block.n}">
  <p class="n">Part {block.n}</p>
  <!-- Focus lands here when someone moves to this stop. -->
  <h2 tabindex="-1">{block.title}</h2>
  {#if block.goal}<p class="goal">{block.goal}</p>{/if}
</header>

<style>
  .part { scroll-margin-top: 20px; }
  h2 { margin: 2px 0 0; font-size: clamp(28px, 4vw, 42px); }
  h2:focus { outline: none; }
  p { margin: 0; }
  .n { color: var(--quiet); font-weight: 700; }
  .goal { margin-top: 10px; font-size: 19px; line-height: 1.45; }
</style>
