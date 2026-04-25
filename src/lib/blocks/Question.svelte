<script module lang="ts">
  /** Answers the browser wouldn't save, kept until the page is closed. */
  const unsaved = new Map<string, string>();
</script>

<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { hintFor, isCorrectAnswer, questionKey, type ReviewedQuestion } from '../../content/answers';
  import type { QuestionBlock } from '../../content/schema';
  import LessonIllustration from '../figures/LessonIllustration.svelte';

  let {
    block,
    lessonId = '',
    review,
  }: { block: QuestionBlock; lessonId?: string; review?: ReviewedQuestion } = $props();

  const uid = $props.id();
  const labels = { check: 'Question', 'your-turn': 'Your turn', 'guess-first': 'Guess first' };
  const storageKey = $derived(`ai-engineering:practice:v1:${lessonId}:${review?.id ?? questionKey(block)}`);

  /** Options chosen so far. A question with no checked answer keeps only the latest. */
  let tries = $state<string[]>([]);
  let visualOpen = $state(false);
  let options: HTMLElement;

  const latest = $derived(tries.at(-1));
  const right = $derived(!!review && latest !== undefined && isCorrectAnswer(review, latest));
  const finished = $derived(right || (!!review && tries.length > 1));

  onMount(() => {
    let saved = unsaved.get(storageKey) ?? null;
    try {
      saved ??= localStorage.getItem(storageKey);
    } catch {
      // Questions still work when storage is blocked.
    }
    if (saved === null || !block.options.includes(saved)) return;
    if (!review || isCorrectAnswer(review, saved)) tries = [saved];
  });

  function save(option: string | null) {
    unsaved.delete(storageKey);
    try {
      if (option === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, option);
    } catch {
      if (option !== null) unsaved.set(storageKey, option);
    }
  }

  function choose(option: string) {
    if (finished || (review && tries.includes(option))) return;
    tries = review ? [...tries, option] : [option];
    save(option);
  }

  async function again() {
    tries = [];
    save(null);
    await tick();
    options.querySelector('button')?.focus();
  }

  function markFor(option: string): 'right' | 'wrong' | undefined {
    if (!review) return undefined;
    if (isCorrectAnswer(review, option)) return finished ? 'right' : undefined;
    return tries.includes(option) ? 'wrong' : undefined;
  }
</script>

<section class="question" aria-labelledby="{uid}-label">
  <h3 id="{uid}-label">{labels[block.kind]}</h3>
  <p id="{uid}-prompt">{block.prompt}</p>

  {#if review?.visual}
    <details bind:open={visualOpen}>
      <summary>{review.visual === 'regression' ? 'Try it on the chart' : 'See the figure again'}</summary>
      {#if visualOpen}<LessonIllustration visual={review.visual} practice reveal={finished} />{/if}
    </details>
  {/if}

  <div class="options" role="group" aria-labelledby="{uid}-prompt" bind:this={options}>
    {#each block.options as option (option)}
      {@const mark = markFor(option)}
      <button
        type="button"
        class={mark}
        aria-pressed={review ? undefined : latest === option}
        aria-disabled={finished || mark === 'wrong' ? 'true' : undefined}
        onclick={() => choose(option)}
      >
        <span class="stop" aria-hidden="true"></span>
        <span class="text">{option}</span>
        {#if mark}<strong>{mark === 'wrong' ? 'Not this one' : right ? 'Right' : 'Answer'}</strong>{/if}
      </button>
    {/each}
  </div>

  <div class="feedback" role="status">
    {#if review && finished}
      <p><strong>{right ? 'Right.' : 'Here’s how it works.'}</strong> {review.explanation}</p>
    {:else if review && latest !== undefined}
      <p>{hintFor(review, latest)} <strong>Try again.</strong></p>
    {:else if latest !== undefined}
      <p>We haven't checked the answer to this one yet. Use the example above to test your choice.</p>
    {/if}
  </div>
  {#if finished}<button type="button" class="again" onclick={again}>Answer again</button>{/if}
</section>

<style>
  .question { margin: 34px 0 0; padding: 24px 20px 22px; background: var(--ink); color: var(--paper); }
  h3 { margin: 0 0 8px; font-size: 24px; }
  p { margin: 0; }
  button { font: 600 18px/1.35 var(--font-body); color: inherit; cursor: pointer; }
  button:focus-visible, summary:focus-visible { outline-color: var(--here); }
  .options { margin-top: 16px; border-top: 1px solid #52668a; }
  .options button {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 14px;
    width: 100%;
    min-height: 54px;
    padding: 11px 10px 8px;
    border: 0;
    border-bottom: 1px solid #52668a;
    background: none;
    text-align: left;
  }
  .options button[aria-disabled] { cursor: default; }
  .stop { flex: none; width: 24px; height: 24px; margin-top: -3px; border: 5px solid var(--paper); border-radius: 50%; }
  [aria-pressed='true'] .stop { background: var(--here); }
  .text { flex: 1 1 60%; min-width: 0; overflow-wrap: anywhere; }
  .options strong { margin-left: 38px; font-weight: 800; }
  .options .right { background: var(--right); }
  .options .right .stop { background: var(--paper); }
  .options .wrong { background: var(--wrong); }
  .feedback p { margin-top: 16px; }
  .again {
    min-height: 46px;
    margin-top: 6px;
    padding: 4px 0 0;
    border: 0;
    background: none;
    font-size: 17px;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  details { margin-top: 6px; }
  summary { min-height: 44px; padding: 13px 0 6px; font-weight: 700; cursor: pointer; }
  details :global(.illustration) { color: var(--ink); }
  @media (min-width: 560px) {
    .question { padding: 26px 28px 24px; }
    .options strong { margin-left: auto; }
  }
  @media (hover: hover) and (pointer: fine) {
    .options button:not([aria-disabled]):hover { background: #1d3963; }
  }
</style>
