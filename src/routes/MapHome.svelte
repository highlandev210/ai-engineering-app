<script lang="ts">
  import { getCollections } from '../content';
  import RouteMap from '../lib/RouteMap.svelte';
  import StartPicker from '../lib/StartPicker.svelte';
  import { currentEntry, reachedLabel, route, starts, type StartId } from '../lib/journey';
  import { lessonHref } from '../lib/learning';
  import { progress } from '../lib/progress';

  const [track] = getCollections();
  const { completed, lastRead, start: savedStart, stops, view } = progress;

  const start = $derived($savedStart || 'learn');
  const current = $derived(currentEntry(start, $lastRead, $completed));
  const onRoute = $derived(route(start));
  const done = $derived(onRoute.filter(({ lesson }) => $completed.has(lesson.id)).length);

  let changing = $state(false);
  let choice = $state<StartId | ''>('');
  let toggle: HTMLButtonElement;

  const shown = $derived(changing && choice ? choice : start);
  const line = $derived(starts.find(({ id }) => id === shown)!.line);

  function change() {
    choice = start;
    changing = !changing;
  }

  function take(id: StartId) {
    progress.setStart(id);
    changing = false;
    toggle.focus();
  }
</script>

<svelte:head><title>Map | AI Engineering</title></svelte:head>

<div class="page home">
  {#if changing}
    <h1>Where are you getting on?</h1>
    <StartPicker bind:selected={choice} action="Use this route" onstart={take} />
  {:else}
    <section class="next line-{line}">
      {#if current}
        <h1>{current.lesson.title}</h1>
        <p class="where">
          {current.module.title}, lesson {Number(current.lesson.number)}.
          {#if $view !== 'page'}{reachedLabel(current.lesson, $stops[current.lesson.id] ?? [])}.{/if}
        </p>
        <p class="ways">
          <a class="button" href={lessonHref(track, current.module, current.lesson)}>Continue</a>
          {#if start === 'tools' && current.lesson.id === route('learn')[0].lesson.id}
            <a href="#/python">Get a little Python first</a>
          {/if}
        </p>
      {:else}
        <h1>You’ve reached the end of the line</h1>
        <p class="where">Every lesson on your route is done. There are more to explore off it.</p>
        <a class="button" href="#/lessons">See all lessons</a>
      {/if}
      <p class="count">{done} of {onRoute.length} lessons done on your route</p>
    </section>
  {/if}

  <button type="button" class="change" aria-expanded={changing} bind:this={toggle} onclick={change}>
    Change where I started
  </button>

  <RouteMap start={shown} here={current?.module.slug} completed={$completed} />
</div>

<style>
  .home { padding-block: clamp(24px, 4vw, 44px) 56px; }
  .next {
    display: grid;
    justify-items: start;
    padding: clamp(22px, 3vw, 34px) clamp(18px, 3vw, 36px);
    border-left: 12px solid var(--line-color);
    background: var(--pale);
  }
  h1 { margin: 0; font-size: clamp(30px, 4.6vw, 52px); }
  .home > h1 { margin-bottom: 22px; }
  p { margin: 0; }
  .where { margin: 10px 0 22px; font-size: 19px; }
  .ways { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 22px; }
  .ways a:not(.button) { display: inline-flex; align-items: center; min-height: 44px; padding-top: 4px; font-weight: 700; }
  .button { min-width: 160px; }
  .count { margin-top: 20px; color: var(--quiet); font-weight: 600; }
  .change {
    min-height: 48px;
    margin: 10px 0 22px;
    padding: 4px 0 0;
    border: 0;
    background: none;
    color: var(--blue);
    font: 700 17px/1.3 var(--font-body);
    text-decoration: underline;
    text-underline-offset: 4px;
    cursor: pointer;
  }
</style>
