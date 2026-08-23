<script lang="ts">
  import { route, starts, type StartId } from './journey';

  let { selected = $bindable(), action, onstart }: {
    selected: StartId | '';
    /** What the button says once a start is chosen. */
    action: string;
    onstart: (id: StartId) => void;
  } = $props();

  const chosen = $derived(starts.find(({ id }) => id === selected));
  const first = $derived(chosen && route(chosen.id)[0]);
</script>

<div class="picker">
  <div class="starts" role="group" aria-label="Where to start">
    {#each starts as { id, line, label } (id)}
      <button type="button" class="line-{line}" aria-pressed={selected === id} onclick={() => (selected = id)}>
        <span class="stop" aria-hidden="true"></span>{label}
      </button>
    {/each}
  </div>
  <div aria-live="polite">
    {#if chosen && first}
      <div class="first line-{chosen.line}">
        <h2>{first.lesson.title}</h2>
        <p class="where">{first.module.title}, lesson {Number(first.lesson.number)}</p>
        <p>{chosen.intro}</p>
        <button type="button" class="button" onclick={() => onstart(chosen.id)}>{action}</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .picker { display: grid; gap: 24px 56px; align-items: start; }
  .starts { display: grid; border-top: 3px solid var(--ink); }
  .starts button {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 64px;
    padding: 8px 10px 5px;
    border: 0;
    border-bottom: 1px solid var(--off);
    background: none;
    color: var(--ink);
    font: 600 18px/1.25 var(--font-body);
    text-align: left;
    cursor: pointer;
  }
  .starts button[aria-pressed='true'] { background: var(--ink); color: var(--paper); }
  .stop {
    flex: none;
    width: 30px;
    height: 30px;
    margin-top: -3px;
    border: 8px solid var(--line-color);
    border-radius: 50%;
    background: var(--paper);
  }
  [aria-pressed='true'] .stop { background: var(--here); }
  .first { padding: 22px 24px 24px; border-left: 12px solid var(--line-color); background: var(--pale); }
  h2 { margin: 0; font-size: 27px; }
  p { margin: 8px 0 0; }
  .where { margin-top: 4px; font-weight: 600; }
  .button { margin-top: 20px; }
  @media (min-width: 760px) {
    .picker { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
    .starts button { font-size: 20px; }
  }
  @media (hover: hover) and (pointer: fine) {
    .starts button[aria-pressed='false']:hover { background: var(--pale); }
  }
</style>
