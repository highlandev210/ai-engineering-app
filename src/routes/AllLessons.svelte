<script lang="ts">
  import { onDestroy } from 'svelte';
  import { replace, router } from 'svelte-spa-router';
  import { getCollections, search } from '../content';
  import type { LessonRef } from '../content/schema';
  import { findEntry, isShort } from '../lib/journey';
  import { lessonHref, moduleHref } from '../lib/learning';
  import { progress } from '../lib/progress';

  const [track] = getCollections();
  const { completed } = progress;
  const query = $derived(new URLSearchParams(router.querystring).get('q')?.trim() ?? '');

  let typed = $state('');
  let sent = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let box: HTMLInputElement;

  // Follow the address when it changes by itself (Back, a link), but not while someone is typing.
  $effect(() => {
    if (query === sent) return;
    typed = query;
    sent = query;
  });
  onDestroy(() => clearTimeout(timer));

  function send(text: string) {
    clearTimeout(timer);
    sent = text.trim();
    replace(sent ? `/lessons?${new URLSearchParams({ q: sent })}` : '/lessons');
  }

  function oninput() {
    clearTimeout(timer);
    timer = setTimeout(() => send(typed), 200);
  }

  function clear() {
    typed = '';
    send('');
    box.focus();
  }

  let attempt = $state(0);
  const results = $derived.by(() => {
    void attempt;
    return search(query);
  });
</script>

<svelte:head><title>All lessons | AI Engineering</title></svelte:head>

{#snippet status(lesson: LessonRef)}
  {#if $completed.has(lesson.id)}<span class="note done">Done</span>{/if}
  {#if isShort(lesson)}<span class="note">Part 1 only</span>{/if}
{/snippet}

<div class="page lessons">
  <h1>All lessons</h1>
  <form role="search" onsubmit={(event) => { event.preventDefault(); send(typed); }}>
    <label for="lesson-search">Search every lesson</label>
    <input
      id="lesson-search"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      bind:this={box}
      bind:value={typed}
      {oninput}
    />
  </form>

  {#if query}
    <div aria-live="polite">
      {#await results}
        <p>Searching…</p>
      {:then hits}
        {#if hits.length}
          <p>{hits.length} {hits.length === 1 ? 'lesson matches' : 'lessons match'} “{query}”</p>
        {:else}
          <p>No lessons match “{query}”</p>
        {/if}
      {:catch}
        <p>Search didn’t load. Check your connection.</p>
        <button class="button plain" type="button" onclick={() => (attempt += 1)}>Try again</button>
      {/await}
    </div>
    <button class="button plain" type="button" onclick={clear}>Clear search</button>
    {#await results then hits}
      <ul class="rows" aria-label="Search results">
        {#each hits as hit (hit.id)}
          {@const { module, lesson } = findEntry(hit.id)!}
          <li>
            <a href={lessonHref(track, module, lesson)}>
              <span class="name">{lesson.title}</span>
              <span class="note">{module.title}</span>
              {@render status(lesson)}
            </a>
          </li>
        {/each}
      </ul>
    {:catch}<!-- shown above -->{/await}
  {:else}
    {#each track.modules as module (module.id)}
      <details>
        <summary>
          <h2>{module.title}</h2>
          <span class="about">{module.summary}</span>
          <span class="note">{module.lessons.length} lessons</span>
        </summary>
        <ol class="rows">
          {#each module.lessons as lesson (lesson.id)}
            <li>
              <a href={lessonHref(track, module, lesson)}>
                <span class="name">{lesson.title}</span>
                {@render status(lesson)}
              </a>
            </li>
          {/each}
        </ol>
        <a class="button plain" href={moduleHref(track, module)}>Open {module.title}</a>
      </details>
    {/each}
  {/if}
</div>

<style>
  .lessons { padding-block: clamp(28px, 5vw, 56px) 72px; }
  h1 { margin: 0; font-size: clamp(36px, 5.4vw, 60px); }
  form { max-width: 520px; margin: 22px 0 28px; }
  label { display: block; margin-bottom: 4px; font-weight: 700; }
  input {
    width: 100%;
    min-height: 52px;
    padding: 4px 14px 0;
    border: 2px solid var(--ink);
    border-radius: 4px;
    background: var(--paper);
    color: var(--ink);
    font: 600 18px/1.3 var(--font-body);
  }
  p { margin: 0 0 12px; }

  details { border-top: 1px solid var(--off); }
  details:last-of-type { border-bottom: 1px solid var(--off); }
  summary {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 20px;
    align-items: baseline;
    padding: 18px 34px 14px 4px;
    position: relative;
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker { display: none; }
  summary::after {
    position: absolute;
    top: 27px;
    right: 8px;
    width: 11px;
    height: 11px;
    border: solid var(--ink);
    border-width: 0 3px 3px 0;
    content: '';
    transform: rotate(45deg);
  }
  details[open] summary::after { top: 33px; transform: rotate(-135deg); }
  h2 { margin: 0; font-size: 23px; }
  .about { grid-column: 1; grid-row: 2; }
  details .button { margin: 14px 0 26px; }

  .rows { margin: 0; padding: 0; list-style: none; }
  .rows li + li { border-top: 1px solid var(--off); }
  .rows a {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 18px;
    min-height: 48px;
    padding: 13px 4px 9px;
    color: var(--ink);
    text-decoration: none;
  }
  .name { flex: 1 1 260px; min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
  .note { color: var(--quiet); font-size: 15px; font-weight: 600; }
  .note.done { color: var(--right); font-weight: 700; }
  button + .rows { margin-top: 16px; }
  @media (hover: hover) and (pointer: fine) {
    summary:hover, .rows a:hover { background: var(--pale); }
  }
</style>
