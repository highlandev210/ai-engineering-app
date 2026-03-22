<script lang="ts">
  import type { SectionBlock } from '../../content/schema';
  let { block }: { block: SectionBlock } = $props();
</script>

<!-- Focus lands here when someone moves to this stop. -->
<h2 tabindex="-1">{block.title}</h2>

<style>
  h2 { margin: 44px 0 0; font-size: clamp(26px, 3.6vw, 36px); }
  h2:first-child { margin-top: 0; }
  h2:focus { outline: none; }
</style>
