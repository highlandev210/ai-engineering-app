<script lang="ts">
  import type { RememberBlock, ResourceItem } from '../../content/schema';

  let { block, onpart }: { block: RememberBlock; onpart?: (n: number) => void } = $props();

  function open(event: MouseEvent, part: number) {
    event.preventDefault();
    onpart?.(part);
  }
</script>

{#snippet resources(title: string, items?: ResourceItem[])}
  {#if items?.length}
    <section>
      <h3>{title}</h3>
      <ul class="rows">
        {#each items as item, i (i)}
          <li>
            {item.title}
            {#if item.url}
              <a class="out" href={item.url} target="_blank" rel="noopener noreferrer">
                Open<span class="sr"> {item.title}</span> <span aria-hidden="true">↗</span>
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}
{/snippet}

<div class="remember">
  {#if block.parts?.length}
    <ol class="rows">
      {#each block.parts as item, i (i)}
        <li>
          <a class="part" href="#part-{item.part}" onclick={(event) => open(event, item.part)}>
            <span class="n">Part {item.part}</span> <span>{item.title}</span>
          </a>
          <p>{item.summary}</p>
        </li>
      {/each}
    </ol>
  {/if}

  {#if block.cheatSheet?.length}
    <section>
      <h3>The lesson on one page</h3>
      <div class="sheet">
        {#each block.cheatSheet as group, i (i)}
          <div>
            {#if group.heading}<h4>{group.heading}</h4>{/if}
            <ul>
              {#each group.points as point, j (j)}<li>{point}</li>{/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if block.tryThis}
    <section class="try">
      <h3>{block.tryThis.title || 'Try this'}</h3>
      {#if block.tryThis.description}<p>{block.tryThis.description}</p>{/if}
      {#if block.tryThis.requirements}<p><strong>You need:</strong> {block.tryThis.requirements}</p>{/if}
      {#if block.tryThis.lookFor?.length}
        <h4>Look for</h4>
        <ul>
          {#each block.tryThis.lookFor as item, i (i)}<li>{item}</li>{/each}
        </ul>
      {/if}
    </section>
  {/if}

  {#if block.glossary?.length}
    <section>
      <h3>The words, in plain language</h3>
      <dl class="rows">
        {#each block.glossary as entry, i (i)}
          <div>
            <dt>{entry.term}</dt>
            <dd>{entry.definition}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/if}

  {@render resources('Watch', block.watch)}
  {@render resources('Read next', block.readNext)}
</div>

<style>
  .remember { display: grid; gap: 38px; margin-top: 22px; }
  .remember > * { min-width: 0; }
  h3 { margin: 0 0 10px; font-size: 24px; }
  h4 { margin: 0 0 6px; font-size: 17px; font-weight: 800; line-height: 1.3; }
  p { margin: 8px 0 0; }
  ul, ol, dl { margin: 0; }
  .rows { padding: 0; border-top: 3px solid var(--ink); list-style: none; }
  .rows > * { padding: 14px 0 11px; border-bottom: 1px solid var(--off); }
  .rows p { margin-top: 0; }
  .part { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0 10px; min-height: 44px; padding-top: 10px; font-weight: 700; }
  .n { color: var(--ink); font-weight: 800; }
  .sheet { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 12px; }
  .sheet > div { padding: 18px 20px 15px; background: var(--pale); }
  .sheet ul, .try ul { display: grid; gap: 7px; padding-left: 20px; }
  .sheet ul { font-size: 16px; line-height: 1.45; }
  .try { padding: 22px 24px 20px; border: 3px solid var(--ink); border-radius: 4px; }
  .try h4 { margin-top: 18px; }
  dt { font-weight: 800; }
  dd { margin: 2px 0 0; }
  .out { display: flex; align-items: center; gap: 4px; width: fit-content; min-height: 44px; font-weight: 700; }
</style>
