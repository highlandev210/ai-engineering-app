<svelte:head><title>Page not found | AI Engineering</title></svelte:head>

<section class="page missing">
  <h1>This page isn’t on the map</h1>
  <p>The address may be mistyped, or the lesson may have moved.</p>
  <p class="ways">
    <a class="button" href="#/">Go to the map</a>
    <a class="button plain" href="#/lessons">See all lessons</a>
  </p>
</section>

<style>
  .missing { padding-block: clamp(40px, 8vw, 88px); }
  h1 { margin: 0; font-size: clamp(32px, 5vw, 52px); }
  p { margin: 14px 0 0; }
  .ways { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
</style>
