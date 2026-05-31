<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { push, replace, router } from 'svelte-spa-router';
  import { getCollection, getModule, loadLesson } from '../content';
  import type { Lesson } from '../content/schema';
  import BlockRenderer from '../lib/blocks/BlockRenderer.svelte';
  import LightStreet from '../lib/LightStreet.svelte';
  import StopRail from '../lib/StopRail.svelte';
  import { isShort, moduleLine, nextStep } from '../lib/journey';
  import { lessonHref } from '../lib/learning';
  import { progress } from '../lib/progress';
  import { buildStops, openingStop, readStopAddress, type Stop } from '../lib/stops';
  import NotFound from './NotFound.svelte';

  let { params = {} }: { params?: Record<string, string> } = $props();
  const { completed, start, stops: savedStops, view } = progress;

  const track = $derived(getCollection(params.collection ?? ''));
  const mod = $derived(getModule(params.collection ?? '', params.module ?? ''));
  const address = $derived(readStopAddress(params.lesson ?? '', router.querystring));
  const ref = $derived(mod?.lessons.find(({ slug }) => slug === address.slug));
  const home = $derived(track && mod && ref ? lessonHref(track, mod, ref) : '');

  let lesson = $state.raw<Lesson>();
  let failed = $state(false);
  const fullPage = $derived($view === 'page');
  const street: Stop = { key: 'street', title: 'Light up the street', blocks: [], optional: true };
  const stops = $derived.by(() => {
    if (!lesson) return [];
    const own = buildStops(lesson);
    return lesson.id === 'courses/classical-ml/01' && !fullPage ? [street, ...own] : own;
  });
  const complete = $derived(!!ref && $completed.has(ref.id));
  const done = $derived(complete ? stops.map(({ key }) => key) : (ref && $savedStops[ref.id]) || []);

  // Chosen when the lesson or its address changes, not each time a stop is finished.
  const current = $derived.by<Stop | undefined>(() => {
    if (!stops.length) return undefined;
    const asked = address.key;
    return untrack(() => openingStop(stops, asked, done, complete));
  });
  const next = $derived(current && stops[stops.indexOf(current) + 1]);

  let article = $state<HTMLElement>();
  const hrefFor = (key: string) => `${home}?part=${key}`;

  async function load(id: string) {
    failed = false;
    try {
      const loaded = await loadLesson(id);
      if (ref?.id === id) lesson = loaded;
    } catch {
      if (ref?.id === id) failed = true;
    }
  }

  async function retry() {
    if (!ref) return;
    await load(ref.id);
    // Some browsers remember a failed download, and an update can replace it. A fresh page fixes both.
    if (failed && navigator.onLine) location.reload();
  }

  $effect(() => {
    const id = ref?.id;
    lesson = undefined;
    if (id) untrack(() => load(id));
  });

  $effect(() => {
    if (lesson) progress.setLastRead(lesson.id);
  });

  // Put the open stop in the address, so Back, refresh and shared links all lead to it.
  $effect(() => {
    // On the way to another page the address changes before this page goes.
    const stillHere = router.location?.split('#')[0] === home.slice(1);
    if (stillHere && current && !fullPage && address.key !== current.key) replace(hrefFor(current.key).slice(1));
  });

  let shown: { lesson?: Lesson; key?: string; fullPage?: boolean } = {};
  $effect(() => {
    const now = { lesson, key: fullPage ? address.key : current?.key, fullPage };
    const before = shown;
    shown = now;
    if (!now.lesson || !now.key || (before.lesson === now.lesson && before.key === now.key)) return;
    if (before.lesson === now.lesson && !before.fullPage && !fullPage) untrack(() => leave(before.key, now.key));
    if (fullPage) tick().then(() => scrollToStop(now.key!));
    else if (before.lesson === now.lesson && before.key) tick().then(focusStop);
  });

  /** Moving forward finishes a stop, whichever link someone used. */
  function leave(from?: string, to?: string) {
    const place = (key?: string) => stops.findIndex((stop) => stop.key === key);
    if (ref && from && place(from) >= 0 && place(from) < place(to)) progress.markStop(ref.id, from);
  }

  function focusStop() {
    if (window.scrollY) window.scrollTo(0, 0);
    article?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }

  function scrollToStop(key: string) {
    const section = article?.querySelector<HTMLElement>(`[data-stop="${CSS.escape(key)}"]`);
    section?.scrollIntoView();
    section?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }

  /** On the full page, a link to the part already in the address changes nothing, so go there ourselves. */
  function openAgain(key: string) {
    if (address.key === key && fullPage) scrollToStop(key);
  }

  function openPart(n: number) {
    const key = String(n);
    if (address.key === key && fullPage) scrollToStop(key);
    else push(hrefFor(key).slice(1));
  }

  let finished = $state<HTMLElement>();
  async function finish() {
    if (!ref || !current) return;
    progress.markStop(ref.id, current.key);
    progress.markComplete(ref.id);
    await tick();
    finished?.focus();
  }

  function goLabel({ key, title }: Stop) {
    if (key === 'recap') return 'Go to the recap';
    return key === 'check' ? `Go to ${title}` : `Go to part ${key}`;
  }

  const after = $derived(ref && nextStep($start || 'learn', ref.id));
</script>

<svelte:head>{#if ref}<title>{ref.title} | AI Engineering</title>{/if}</svelte:head>

{#snippet blocks(stop: Stop)}
  {#each stop.blocks as block, i (i)}
    <BlockRenderer {block} lessonId={lesson!.id} open={fullPage} onpart={openPart} />
  {/each}
{/snippet}

{#snippet introduction()}
  {#if lesson!.standfirst}<p class="intro">{lesson!.standfirst}</p>{/if}
  {#if lesson!.access && lesson!.access !== 'Free'}<p class="access">{lesson!.access}</p>{/if}
{/snippet}

{#snippet whatNext()}
  <section class="after">
    <h2 tabindex="-1" bind:this={finished}>Lesson done</h2>
    {#if after?.kind === 'lesson'}
      <p>Next stop: <a class="button" href={lessonHref(track!, after.entry.module, after.entry.lesson)}>{after.entry.lesson.title}</a></p>
    {:else if after?.kind === 'python'}
      <p>Next stop: <a class="button" href="#/python">A little Python</a></p>
    {:else if after}
      <p>{after.finished ? 'You’ve reached the end of the line.' : 'That’s the last lesson here.'} <a href="#/">Back to the map</a></p>
    {/if}
  </section>
{/snippet}

{#if !track || !mod || !ref}
  <NotFound />
{:else if failed}
  <section class="page message">
    <h1>{ref.title}</h1>
    <p>This lesson didn't load.</p>
    <p>Check your connection, then try again.</p>
    <button type="button" class="button" onclick={retry}>Try again</button>
  </section>
{:else if !lesson || !current}
  <p class="page message loading" role="status">Loading the lesson…</p>
{:else}
  <div class="layout line-{moduleLine(mod.slug)}">
    <div class="side">
      <div class="side-inner">
        <StopRail {stops} current={fullPage ? '' : current.key} {done} {hrefFor} onopen={openAgain} />
        <button type="button" class="view" onclick={() => progress.setView(fullPage ? 'stops' : 'page')}>
          {fullPage ? 'Show one stop at a time' : 'Show full page'}
        </button>
      </div>
    </div>

    <article bind:this={article}>
      {#if fullPage}
        <h1>{lesson.title}</h1>
        {@render introduction()}
        {#each stops as stop (stop.key)}
          <section class="stop" data-stop={stop.key}>{@render blocks(stop)}</section>
        {/each}
      {:else}
        {#key current}
          {#if current.key === '1'}
            <h1>{lesson.title}</h1>
            {@render introduction()}
          {:else}
            <h1 class="small">{lesson.title}</h1>
          {/if}
          {#if current === street}<LightStreet />{/if}
          {@render blocks(current)}
        {/key}
      {/if}

      {#if isShort(ref)}
        <p class="short">The rest of this lesson isn't available here.</p>
      {/if}

      {#if complete && (fullPage || !next)}
        {@render whatNext()}
      {:else if fullPage}
        <p class="go"><button type="button" class="button" onclick={finish}>Mark complete</button></p>
      {:else if next}
        <p class="go">
          <a class="button" href={hrefFor(next.key)}>{goLabel(next)}</a>
          {#if Number(next.key)}<span>Next stop: {next.title}</span>{/if}
        </p>
      {:else}
        <p class="go"><button type="button" class="button" onclick={finish}>Finish lesson</button></p>
      {/if}
    </article>
  </div>
{/if}

<style>
  .side { padding: 14px 20px 4px; background: var(--pale); }
  article { max-width: 856px; min-width: 0; padding: 26px 20px 64px; overflow-wrap: anywhere; }
  h1 { margin: 0; font-size: clamp(34px, 5vw, 58px); }
  h1.small { margin-bottom: 14px; color: var(--quiet); font-size: 18px; font-weight: 700; letter-spacing: 0; line-height: 1.3; }
  .intro { max-width: 60ch; margin: 14px 0 38px; font-size: 20px; line-height: 1.45; }
  .access { margin: -20px 0 38px; padding: 15px 18px 12px; background: var(--pale); font-size: 16px; }
  .stop + .stop { margin-top: 72px; }
  .stop { scroll-margin-top: 20px; }
  .view {
    min-height: 44px;
    padding: 4px 0 0;
    border: 0;
    background: none;
    color: var(--blue);
    font: 600 16px/1.3 var(--font-body);
    text-decoration: underline;
    text-underline-offset: 4px;
    cursor: pointer;
  }
  .short { margin: 36px 0 0; font-weight: 600; }
  .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; margin: 36px 0 0; font-weight: 600; }
  .go span { padding-top: 3px; }
  .after { margin-top: 44px; padding: 24px 24px 22px; border-left: 12px solid var(--line-color); background: var(--pale); }
  .after h2 { margin: 0; font-size: 28px; }
  .after h2:focus { outline: none; }
  .after p { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 12px 0 0; font-size: 20px; }
  .after a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 700; }
  .message { padding-block: 48px; }
  .message p { margin: 14px 0 0; }
  .message .button { margin-top: 22px; }
  /* Most lessons arrive at once, so only mention loading when it takes a moment. */
  .loading { margin: 0; animation: appear 0s 500ms both; }
  @keyframes appear { from { visibility: hidden; } }

  @media (min-width: 760px) {
    .layout {
      display: grid;
      grid-template-columns: calc(max(0px, (100vw - 1160px) / 2) + 290px) minmax(0, 1fr);
      min-height: calc(100svh - 62px);
    }
    .side { padding: 40px 24px 40px calc(max(0px, (100vw - 1160px) / 2) + 40px); }
    .side-inner { position: sticky; top: 32px; }
    .view { margin-top: 18px; }
    article { padding: 38px 48px 88px; }
  }
</style>
