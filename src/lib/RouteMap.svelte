<script lang="ts">
  import { getCollections } from '../content';
  import { lines, moduleCount, routeModules, type LineId, type StartId } from './journey';
  import { moduleHref } from './learning';

  let { start, here, completed }: {
    start?: StartId;
    /** Slug of the module the learner is in. */
    here?: string;
    completed: ReadonlySet<string>;
  } = $props();

  const [track] = getCollections();

  // Six stops along the top, then six along the bottom from right to left.
  const labels: [slug: string, ...label: string[]][] = [
    ['engineering-toolkit', 'Engineering', 'Toolkit'],
    ['classical-ml', 'Classical Machine', 'Learning'],
    ['neural-networks', 'Neural', 'Networks'],
    ['tokens-embeddings', 'Tokens and', 'Embeddings'],
    ['transformers', 'Transformers'],
    ['training-tuning', 'Training', 'and Tuning'],
    ['inference-serving', 'Inference', 'and Serving'],
    ['prompting', 'Prompting'],
    ['evals', 'Evaluation'],
    ['search-retrieval', 'Search and', 'Retrieval'],
    ['ai-agents', 'Agents'],
    ['production-ai', 'Production AI'],
  ];
  const stops = labels.map(([slug, ...label], i) => {
    const top = i < 6;
    return {
      slug, label, top,
      x: top ? 90 + 160 * i : 890 - 160 * (i - 6),
      y: top ? 90 : 250,
      module: track.modules.find((module) => module.slug === slug)!,
    };
  });
  const stopFor = (slug: string) => stops.find((stop) => stop.slug === slug)!;

  const lineNames: { id: LineId; name: string; x: number; y: number }[] = [
    { id: 'green', name: 'Green line', x: 170, y: 122 },
    { id: 'red', name: 'Red line', x: 330, y: 122 },
    { id: 'blue', name: 'Blue line', x: 650, y: 230 },
  ];
  const lineIds = lineNames.map(({ id }) => id);

  const segments = lineIds.flatMap((line) =>
    lines[line].slice(1).map((to, i) => {
      const a = stopFor(lines[line][i]);
      const b = stopFor(to);
      const turns = a.top && !b.top && a.x === b.x;
      return {
        line,
        from: a.slug,
        to,
        d: turns ? `M${a.x} ${a.y}h20a80 80 0 0 1 0 160h-20` : `M${a.x} ${a.y}L${b.x} ${b.y}`,
      };
    }),
  );

  const route = $derived(start ? routeModules(start) : stops.map(({ slug }) => slug));
  const offRoute = $derived(stops.filter(({ slug }) => !route.includes(slug)));
  /** Which line runs between two modules that follow each other on the route. */
  const lineBetween = (from: string, to?: string) => segments.find((s) => s.from === from && s.to === to)?.line;
  const isLive = (from: string, to: string) => !start || route[route.indexOf(from) + 1] === to && route.includes(from);
  const lineIsLive = (line: LineId) => segments.some((s) => s.line === line && isLive(s.from, s.to));

  const isFinished = (slug: string) => {
    const { done, total } = moduleCount(start ?? 'tools', slug, completed);
    return total > 0 && done === total;
  };

  function nameOf(slug: string) {
    return [
      stopFor(slug).module.title,
      here === slug && 'you are here',
      isFinished(slug) && 'finished',
      !route.includes(slug) && 'not on your route',
    ].filter(Boolean).join(', ');
  }
</script>

{#snippet listed(slug: string, line?: LineId, join?: LineId)}
  <li class={line ? `line-${line}` : 'last'}>
    <a
      href={moduleHref(track, stopFor(slug).module)}
      aria-label={nameOf(slug)}
      aria-current={here === slug ? 'step' : undefined}
      class={{ here: here === slug, done: isFinished(slug), off: !route.includes(slug) }}
    >
      <span class="title">{stopFor(slug).module.title}</span>
      {#if here === slug}<span class="flag">You are here</span>{/if}
    </a>
    {#if join}<span class="line-name line-{join}">{lineNames.find(({ id }) => id === join)!.name}</span>{/if}
  </li>
{/snippet}

<nav class="route-map" aria-label="Route map">
  <svg viewBox="0 -8 1020 358">
    {#each segments as { line, from, to, d } (d)}
      <path class={[`line-${line}`, { off: !isLive(from, to) }]} {d} />
    {/each}
    {#each lineNames as { id, name, x, y } (id)}
      <text class={['line-name', `line-${id}`, { off: !lineIsLive(id) }]} {x} {y}>{name}</text>
    {/each}
    {#each stops as { slug, label, top, x, y, module } (slug)}
      {@const labelY = top ? y - 28 - 20 * (label.length - 1) : y + 42}
      {@const flagY = top ? labelY - 45 : labelY + 20 * (label.length - 1) + 10}
      <a
        href={moduleHref(track, module)}
        aria-label={nameOf(slug)}
        aria-current={here === slug ? 'step' : undefined}
        class={{ here: here === slug, done: isFinished(slug), off: !route.includes(slug) }}
      >
        <rect class="hit" x={x - 76} y={top ? y - 72 : y - 24} width="152" height="96" />
        <circle cx={x} cy={y} r="13" />
        {#each label as words, i (i)}<text {x} y={labelY + 20 * i}>{words}</text>{/each}
        {#if here === slug}
          <rect class="flag" x={x - 53} y={flagY} width="106" height="25" rx="3" />
          <text class="flag-text" {x} y={flagY + 18}>You are here</text>
        {/if}
      </a>
    {/each}
  </svg>

  <div class="stops">
    <ol>
      {#each route as slug, i (slug)}
        {@const line = lineBetween(slug, route[i + 1])}
        {@const before = i ? lineBetween(route[i - 1], slug) : undefined}
        {@render listed(slug, line, line !== before ? line : undefined)}
      {/each}
    </ol>
    {#if offRoute.length}
      <h2>Not on your route</h2>
      <ul>
        {#each offRoute as { slug } (slug)}{@render listed(slug)}{/each}
      </ul>
    {/if}
  </div>
</nav>

<style>
  .route-map { container-type: inline-size; }
  svg { display: none; width: 100%; height: auto; overflow: visible; }

  path {
    fill: none;
    stroke: var(--line-color);
    stroke-width: 13;
    stroke-linecap: round;
    transition: stroke 200ms var(--ease-out);
  }
  path.off { stroke: var(--off); }
  text { fill: var(--ink); font: 600 17px var(--font-body); text-anchor: middle; }
  text.line-name { fill: var(--line-color); font-weight: 800; transition: fill 200ms var(--ease-out); }
  text.line-name.off { fill: var(--quiet); font-weight: 600; }
  circle {
    fill: var(--paper);
    stroke: var(--ink);
    stroke-width: 5;
    transition: fill 200ms var(--ease-out), stroke 200ms var(--ease-out);
  }
  .hit { fill: transparent; }
  .done circle { fill: var(--ink); }
  .here circle { fill: var(--here); }
  .off circle { stroke: #8f9db1; }
  .off.done circle { fill: #8f9db1; }
  svg .off text:not(.flag-text) { fill: var(--quiet); }
  svg .flag { fill: var(--here); }
  svg .flag-text { font-size: 15px; font-weight: 700; }

  ol, ul { margin: 0; padding: 0; list-style: none; }
  h2 { margin: 24px 0 8px; font-size: 19px; }
  li {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0 14px;
    min-height: 52px;
    padding-left: 42px;
  }
  li::before {
    position: absolute;
    top: 24px;
    left: 8px;
    width: 10px;
    height: 100%;
    background: var(--line-color);
    content: '';
    transition: background-color 200ms var(--ease-out);
  }
  li.last::before { display: none; }
  li a {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 12px;
    min-height: 48px;
    margin-left: -42px;
    padding-left: 42px;
    color: var(--ink);
    font-weight: 600;
    text-decoration: none;
  }
  li a::before {
    position: absolute;
    top: 11px;
    left: 0;
    width: 26px;
    height: 26px;
    border: 5px solid var(--ink);
    border-radius: 50%;
    background: var(--paper);
    content: '';
  }
  li a.done::before { background: var(--ink); }
  li a.here::before { background: var(--here); }
  li a.off { color: var(--quiet); }
  li a.off::before { border-color: #8f9db1; }
  li a.off.done::before { background: #8f9db1; }
  .title { padding: 12px 0 8px; line-height: 1.3; }
  .stops .flag {
    padding: 4px 8px 1px;
    border-radius: 3px;
    background: var(--here);
    color: var(--ink);
    font-size: 15px;
    font-weight: 700;
  }
  .stops .line-name { padding: 14px 0 6px; color: var(--line-color); font-size: 15px; font-weight: 800; }

  @media (hover: hover) and (pointer: fine) {
    a:hover { text-decoration: underline; text-underline-offset: 4px; }
  }
  @container (min-width: 900px) {
    svg { display: block; }
    .stops { display: none; }
  }
</style>
