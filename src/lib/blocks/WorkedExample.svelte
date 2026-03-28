<script lang="ts">
  import { tick } from 'svelte';
  import type { ExampleBlock } from '../../content/schema';

  let { block, open = false }: { block: ExampleBlock; open?: boolean } = $props();

  const total = $derived(block.steps.length + (block.answer ? 1 : 0));
  // The first line is always there to start from. An answer never is.
  let revealed = $state(0);
  const visible = $derived(open ? total : Math.min(total, revealed + (block.steps.length ? 1 : 0)));
  const left = $derived(total - visible);
  const answerShown = $derived(!!block.answer && visible === total);

  let news = $state('');
  let lines: HTMLElement;

  async function reveal(count: number) {
    const all = [...block.steps.map(({ text }) => text), ...(block.answer ? [`Answer. ${block.answer}`] : [])];
    news = all.slice(visible, visible + count).join('. ');
    revealed += count;
    await tick();
    // The button that was pressed goes away after the last line.
    if (!left) lines.querySelector<HTMLElement>('[data-last]')?.focus();
    else document.activeElement?.scrollIntoView?.({ block: 'nearest' });
  }
</script>

<figure class="worked">
  <figcaption>
    <strong>{block.label}</strong>
    {#if block.title}{block.title}{/if}
  </figcaption>
  {#if block.setup}<p class="setup">{block.setup}</p>{/if}

  <div class="lines" bind:this={lines}>
    {#if block.steps.length}
      <ol>
        {#each block.steps.slice(0, visible) as step, i (i)}
          <li tabindex="-1" data-last={i === total - 1 ? '' : undefined}>{step.text}</li>
        {/each}
      </ol>
    {/if}
    {#if answerShown}
      <p class="answer" tabindex="-1" data-last><strong>Answer</strong> <span>{block.answer}</span></p>
    {/if}
  </div>

  {#if left}
    <p class="more">
      <button type="button" onclick={() => reveal(1)}>{left === 1 && block.answer ? 'Show answer' : 'Show next line'}</button>
      {#if left > 1}<button type="button" class="all" onclick={() => reveal(left)}>Show all</button>{/if}
    </p>
  {/if}
  {#if !open}<p class="sr" role="status">{news}</p>{/if}
</figure>

<style>
  .worked { margin: 34px 0 0; }
  figcaption { padding-bottom: 7px; border-bottom: 3px solid var(--ink); font-size: 19px; font-weight: 700; line-height: 1.3; }
  figcaption strong { margin-right: 8px; font-weight: 800; }
  .setup { margin: 14px 0 12px; }
  ol { margin: 0; padding: 0; list-style: none; }
  li { padding: 13px 0 10px; border-bottom: 1px solid var(--off); }
  .setup + .lines ol { border-top: 1px solid var(--off); }
  li:focus, .answer:focus { outline: none; }
  .answer { margin: 0; padding: 14px 16px 11px; background: var(--pale); font-weight: 600; }
  .answer strong { margin-right: 8px; font-weight: 800; }
  .more { display: flex; flex-wrap: wrap; gap: 0 24px; margin: 6px 0 0; }
  button {
    min-height: 46px;
    padding: 4px 0 0;
    border: 0;
    background: none;
    color: var(--blue);
    font: 700 17px/1.3 var(--font-body);
    text-decoration: underline;
    text-underline-offset: 4px;
    cursor: pointer;
  }
  .all { font-weight: 600; }
  .more button { scroll-margin-block: 24px; }
</style>
