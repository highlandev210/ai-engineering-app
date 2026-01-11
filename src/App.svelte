<script lang="ts">
  import Router, { router } from 'svelte-spa-router';
  import { routes } from './routes';
  import { getCollection, getModule } from './content';
  import { moduleHref } from './lib/learning';

  const places = [
    { path: '/', label: 'Map' },
    { path: '/lessons', label: 'All lessons' },
  ];

  const path = $derived(router.location ?? '/');
  const parts = $derived(path.split('/').filter(Boolean));
  const track = $derived(getCollection(parts[0] ?? ''));
  const mod = $derived(getModule(parts[0] ?? '', parts[1] ?? ''));
  const lesson = $derived(mod?.lessons.find(({ slug }) => slug === parts[2]?.split('#')[0]));

  let main: HTMLElement;
  let previousPath: string | undefined;

  function pageLoaded({ location }: { location: string }) {
    if (previousPath && previousPath !== location) {
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
    previousPath = location;
  }
</script>

<!-- A plain #main link would change the page address, so move focus ourselves. -->
<a class="skip" href="#main" onclick={(event) => { event.preventDefault(); main.focus(); }}>Skip to content</a>

<header class="sign">
  <div class="page sign-inner">
    <a class="brand" href="#/">AI Engineering</a>
    {#if track && mod && lesson}
      <a class="where" href={moduleHref(track, mod)}>{mod.title}, lesson {Number(lesson.number)}</a>
    {/if}
    <nav aria-label="Main">
      {#each places as place (place.path)}
        <a href={`#${place.path}`} aria-current={path === place.path ? 'page' : undefined}>{place.label}</a>
      {/each}
    </nav>
  </div>
</header>

<main id="main" tabindex="-1" bind:this={main}>
  <Router {routes} onRouteLoaded={pageLoaded} />
</main>

<style>
  .skip {
    position: absolute;
    z-index: 2;
    top: 8px;
    left: 8px;
    padding: 12px 16px 9px;
    background: var(--here);
    color: var(--ink);
    font-weight: 700;
    transform: translateY(-200%);
  }
  .skip:focus { transform: none; }
  .sign { padding-top: env(safe-area-inset-top); background: var(--ink); color: var(--paper); }
  .sign-inner { display: flex; flex-wrap: wrap; align-items: center; gap: 0 24px; min-height: 62px; }
  .sign a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 4px 4px 0;
    border: 0;
    background: none;
    color: inherit;
    font: 600 17px/1.25 var(--font-body);
    text-decoration: none;
  }
  .sign a:focus-visible { outline-color: var(--here); }
  .sign .brand { margin-left: -4px; font-size: 23px; font-weight: 800; letter-spacing: -0.02em; }
  nav { display: flex; gap: 14px; margin-left: auto; }
  .sign nav a { justify-content: center; min-width: 44px; }
  nav a[aria-current] { box-shadow: inset 0 -4px var(--here); }
  main { min-width: 0; }
  main:focus { outline: none; }
  @media (hover: hover) and (pointer: fine) {
    .sign a:hover { text-decoration: underline; text-underline-offset: 5px; }
  }
  @media (max-width: 759px) {
    .sign-inner { min-height: 56px; }
    .sign .where { order: 1; flex: 1 0 100%; margin-left: 0; padding-inline: 0; border-top: 1px solid #52668a; }
  }
</style>
