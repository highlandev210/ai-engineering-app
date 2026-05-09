<script lang="ts">
  import { onMount } from 'svelte';
  import { drawPlot, type Plot } from './plot';

  let { plot, description }: { plot: Plot; description: string } = $props();
  let canvas: HTMLCanvasElement;
  let size = $state({ width: 0, height: 0 });

  onMount(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      size = { width: entry.contentRect.width, height: entry.contentRect.height };
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (size.width && size.height) drawPlot(canvas, plot, size.width, size.height);
  });
</script>

<div role="img" aria-label={description}>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
</div>

<style>
  canvas { display: block; width: 100%; height: clamp(235px, 38vw, 315px); }
</style>
