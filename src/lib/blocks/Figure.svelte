<script lang="ts">
  import type { FigureBlock } from '../../content/schema';
  import type { LessonVisual } from '../../content/lessonExtras';
  import LessonIllustration from '../figures/LessonIllustration.svelte';
  let { block, visual }: { block: FigureBlock; visual?: LessonVisual } = $props();
  const caption = $derived(visual === 'regression' ? `Starting line. ${block.caption}` : block.caption);
</script>

<figure class="figure">
  {#if visual}
    <LessonIllustration {visual} />
  {:else if block.imageDescription}
    <div class="imgdesc">{block.imageDescription}</div>
  {/if}
  {#if block.caption || (visual && block.imageDescription)}
    <figcaption>
      {#if block.figureLabel}<b>{block.figureLabel}.</b>{' '}{/if}{caption}
      {#if visual && block.imageDescription}
        <details><summary>Text description</summary><p>{block.imageDescription}</p></details>
      {/if}
    </figcaption>
  {/if}
</figure>

<style>
  .figure { margin: 32px 0 0; }
  .imgdesc { padding: 18px 20px 15px; border: 2px solid var(--off); border-radius: 4px; }
  figcaption { margin-top: 10px; color: var(--quiet); font-size: 16px; line-height: 1.45; }
  figcaption b { color: var(--ink); }
  summary { min-height: 44px; padding: 12px 0 6px; color: var(--blue); font-weight: 700; cursor: pointer; }
  details p { margin: 0 0 8px; }
</style>
