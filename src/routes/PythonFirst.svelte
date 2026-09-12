<script lang="ts">
  import { getCollections } from '../content';
  import { route } from '../lib/journey';
  import { lessonHref } from '../lib/learning';

  const [track] = getCollections();
  const first = route('learn')[0];
</script>

<svelte:head><title>A little Python | AI Engineering</title></svelte:head>

<section class="page python">
  <h1>The next line needs a little Python</h1>
  <p>
    You can now find your way around a computer, which is where Python starts. The lessons from here read and write
    short pieces of it, and this course doesn’t teach it.
  </p>
  <p>
    The official tutorial is free. Chapters 3 to 5 are a good place to begin: numbers and text, then decisions and
    loops, then lists.
  </p>
  <p class="ways">
    <a class="button" href="https://docs.python.org/3/tutorial/" target="_blank" rel="noopener noreferrer">
      Open the Python tutorial
    </a>
    <a class="button plain" href={lessonHref(track, first.module, first.lesson)}>Go to {first.lesson.title}</a>
  </p>
  <p>Come back whenever you’re ready. Your place is saved in this browser.</p>
</section>

<style>
  .python { padding-block: clamp(32px, 6vw, 72px); }
  h1 { max-width: 18ch; margin: 0; font-size: clamp(32px, 5vw, 56px); }
  p { max-width: 62ch; margin: 18px 0 0; font-size: 19px; }
  .ways { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
</style>
