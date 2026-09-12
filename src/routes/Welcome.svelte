<script lang="ts">
  import { push } from 'svelte-spa-router';
  import { getCollections } from '../content';
  import RouteMap from '../lib/RouteMap.svelte';
  import StartPicker from '../lib/StartPicker.svelte';
  import { route, type StartId } from '../lib/journey';
  import { lessonHref } from '../lib/learning';
  import { progress } from '../lib/progress';

  const [track] = getCollections();
  const { completed } = progress;
  let choice = $state<StartId | ''>('');

  function begin(id: StartId) {
    const { module, lesson } = route(id)[0];
    progress.setStart(id);
    push(lessonHref(track, module, lesson));
  }
</script>

<svelte:head><title>Welcome | AI Engineering</title></svelte:head>

<div class="page welcome">
  <h1>Where are you getting on?</h1>
  <p class="intro">Learn how AI works, one short stop at a time. Pick the line that sounds like you.</p>
  <StartPicker bind:selected={choice} action="Start here" onstart={begin} />
  <div class="map">
    <RouteMap
      start={choice || undefined}
      here={choice ? route(choice)[0].module.slug : undefined}
      completed={$completed}
    />
  </div>
</div>

<style>
  .welcome { padding-block: clamp(28px, 4vw, 44px) 56px; }
  h1 { margin: 0; font-size: clamp(36px, 5.4vw, 62px); }
  .intro { margin: 12px 0 26px; font-size: 19px; }
  .map { margin-top: 36px; }
</style>
