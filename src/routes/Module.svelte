<script lang="ts">
  import { getCollection, getModule } from '../content';
  import { currentEntry, isShort, moduleCount, moduleLine } from '../lib/journey';
  import { lessonHref } from '../lib/learning';
  import { progress } from '../lib/progress';
  import NotFound from './NotFound.svelte';

  let { params = {} }: { params?: Record<string, string> } = $props();
  const track = $derived(getCollection(params.collection ?? ''));
  const mod = $derived(getModule(params.collection ?? '', params.module ?? ''));

  const { lastRead, completed, start: savedStart } = progress;
  const start = $derived($savedStart || 'learn');
  const started = $derived(!!$savedStart || !!$lastRead || $completed.size > 0);
  const here = $derived(started ? currentEntry(start, $lastRead, $completed)?.lesson.id : undefined);
  const count = $derived(moduleCount(start, mod?.slug ?? '', $completed));
  const fullLessons = $derived(mod?.lessons.filter((lesson) => !isShort(lesson)).length);
</script>

<svelte:head>{#if mod}<title>{mod.title} | AI Engineering</title>{/if}</svelte:head>

{#if track && mod}
  <div class="page module">
    <h1>{mod.title}</h1>
    <p class="summary">{mod.summary}</p>
    <p class="count">{count.done} of {count.total} lessons done{count.total < fullLessons! ? ' on your route' : ''}</p>

    <ol class="line-{moduleLine(mod.slug)}" aria-label="Lessons">
      {#each mod.lessons as lesson (lesson.id)}
        {@const done = $completed.has(lesson.id)}
        <li class={{ done, here: here === lesson.id, short: isShort(lesson) }}>
          <span class="stop" aria-hidden="true">{Number(lesson.number)}</span>
          <a href={lessonHref(track, mod, lesson)} aria-current={here === lesson.id ? 'step' : undefined}>{lesson.title}</a>
          {#if here === lesson.id}<span class="flag">You are here</span>{/if}
          {#if done}<span class="note">Done</span>{/if}
          {#if isShort(lesson)}<span class="note quiet">Part 1 only</span>{/if}
          {#if lesson.needs}<p>{lesson.needs}</p>{/if}
        </li>
      {/each}
    </ol>
  </div>
{:else}
  <NotFound />
{/if}

<style>
  .module { padding-block: clamp(28px, 4vw, 48px) 64px; }
  h1 { margin: 0; font-size: clamp(34px, 5vw, 58px); }
  .summary { margin: 12px 0 0; font-size: 19px; }
  .count { margin: 10px 0 30px; color: var(--quiet); font-weight: 600; }

  ol { max-width: 760px; margin: 0; padding: 0; list-style: none; }
  li {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 14px;
    min-height: 66px;
    padding: 9px 10px 15px 60px;
  }
  li:not(:last-child)::before {
    position: absolute;
    top: 24px;
    left: 14px;
    width: 12px;
    height: 100%;
    background: var(--line-color);
    content: '';
  }
  .stop {
    position: absolute;
    top: 4px;
    left: 0;
    display: grid;
    width: 40px;
    height: 40px;
    padding-top: 3px;
    border: 5px solid var(--ink);
    border-radius: 50%;
    background: var(--paper);
    font-size: 16px;
    font-weight: 800;
    line-height: 1;
    place-items: center;
  }
  .short .stop { border-color: #8f9db1; color: var(--quiet); }
  .done .stop { border-color: var(--ink); background: var(--ink); color: var(--paper); }
  .here .stop { background: var(--here); color: var(--ink); }
  a { color: var(--ink); font-size: 19px; font-weight: 700; line-height: 1.3; text-decoration: none; overflow-wrap: anywhere; }
  a::after { position: absolute; inset: 0; content: ''; }
  a:focus-visible { outline: none; }
  a:focus-visible::after { outline: 3px solid var(--blue); outline-offset: -2px; border-radius: 4px; }
  .flag { padding: 4px 8px 1px; border-radius: 3px; background: var(--here); font-size: 15px; font-weight: 700; line-height: 1.3; }
  .note { color: var(--right); font-size: 16px; font-weight: 700; }
  .note.quiet { color: var(--quiet); }
  p { margin: 0; }
  li p { flex: 1 0 100%; margin-top: 2px; color: var(--quiet); font-size: 16px; line-height: 1.45; }
  @media (hover: hover) and (pointer: fine) {
    li:hover a { text-decoration: underline; text-underline-offset: 4px; }
  }
</style>
