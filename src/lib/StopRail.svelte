<script lang="ts">
  import type { Stop } from './stops';

  let { stops, current, done, hrefFor, onopen }: {
    stops: readonly Stop[];
    /** Key of the open stop, or '' when the whole lesson is showing. */
    current: string;
    done: readonly string[];
    hrefFor: (key: string) => string;
    onopen?: (key: string) => void;
  } = $props();
</script>

<nav aria-label="Stops in this lesson">
  <ol>
    {#each stops as { key, title } (key)}
      <li>
        <a
          class={{ done: done.includes(key) }}
          href={hrefFor(key)}
          aria-current={current === key ? 'step' : undefined}
          onclick={() => onopen?.(key)}
        ><span class="name">{title}{#if done.includes(key)}<span class="sr">, done</span>{/if}</span></a>
      </li>
    {/each}
  </ol>
</nav>

<style>
  ol { display: flex; margin: 0; padding: 0; list-style: none; }
  li { position: relative; flex: 1 1 0; }
  /* The line to the next stop. */
  li:not(:last-child)::before {
    position: absolute;
    top: 17px;
    left: 50%;
    width: 100%;
    height: 10px;
    background: var(--line-color);
    content: '';
  }
  a { position: relative; display: block; min-height: 44px; color: var(--ink); text-decoration: none; }
  a::before {
    position: absolute;
    top: 9px;
    left: 50%;
    width: 26px;
    height: 26px;
    margin-left: -13px;
    border: 5px solid var(--ink);
    border-radius: 50%;
    background: var(--paper);
    content: '';
    transition: background-color 200ms var(--ease-out);
  }
  a.done::before { background: var(--ink); }
  a[aria-current]::before { background: var(--here); }

  /* Across the top of a phone there's only room for the stops themselves. */
  @media (max-width: 759px) {
    .name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  }
  @media (min-width: 760px) {
    ol { display: block; }
    li:not(:last-child)::before { top: 24px; left: 8px; width: 10px; height: 100%; }
    a { min-height: 60px; padding: 10px 0 16px 40px; font-weight: 600; line-height: 1.3; }
    a::before { left: 0; margin: 0; }
    a[aria-current] { font-weight: 800; }
  }
  @media (hover: hover) and (pointer: fine) {
    a:hover .name { text-decoration: underline; text-underline-offset: 4px; }
  }
</style>
