<script lang="ts">
  import type { LessonVisual } from '../../content/lessonExtras';
  import type { Plot as PlotData } from './plot';
  import Plot from './Plot.svelte';
  import RegressionExplorer from './RegressionExplorer.svelte';
  import { comparisonPlot, flats, gradientPlot, ink, meanPlot, polynomialPlot, variancePlot } from './classicalML';

  let { visual, practice = false, reveal = false }: { visual: LessonVisual; practice?: boolean; reveal?: boolean } = $props();

  type Key = { label: string; color: string; shape?: 'dashed' | 'dot' | 'ring' };
  type Chart = { title: string; description: string; plot: PlotData; keys: Key[]; note?: string };

  const charts: Partial<Record<LessonVisual, Chart>> = {
    'fit-comparison': {
      title: 'A line and a curve on new flats',
      description: 'Rent rises with floor area on both models. The flexible curve crosses all five training flats and veers away from the new 45 and 70 square metre flats. The straight line predicts new rents more closely on average.',
      plot: comparisonPlot,
      keys: [
        { label: 'Straight line', color: ink.blue }, { label: 'Flexible curve', color: ink.orange, shape: 'dashed' },
        { label: 'Training flats', color: ink.black, shape: 'dot' }, { label: 'New flats', color: ink.black, shape: 'ring' },
      ],
    },
    'gradient-descent': {
      title: 'Three ways to update the line',
      description: 'MSE starts at 17,500. A small step in square metres drops it slowly. A large step diverges. Rescaling the input lets the error fall to nearly 5,000 by step 10.',
      plot: gradientPlot,
      keys: [
        { label: 'Area in m² · rate 0.0001', color: ink.purple, shape: 'dashed' },
        { label: 'Area in m² · rate 0.001', color: ink.orange },
        { label: 'Rescaled area · rate 0.2', color: ink.blue },
      ],
      note: 'The fastest diverging run reaches an MSE of 300,092 after one step and then exceeds the chart.',
    },
    'mean-point': {
      title: 'The fitted line passes through the mean',
      description: 'The fitted line passes through the mean at 66 square metres and $1,820. Dashed guides reach the observed 100 square metre flat, 34 square metres to the right and $630 higher.',
      plot: meanPlot,
      keys: [
        { label: 'Fitted line', color: ink.blue }, { label: 'Observed flats', color: ink.black, shape: 'dot' },
        { label: 'Mean flat (66 m², $1,820)', color: ink.orange, shape: 'ring' },
        { label: 'Δ area = 34 m² · Δ rent = $630', color: ink.orange, shape: 'dashed' },
      ],
    },
    'polynomial-fits': {
      title: 'Two curves fitted to the same 12 points',
      description: 'A degree 3 polynomial follows the dashed wave. A degree 11 polynomial crosses all 12 noisy measurements and swings sharply near the ends. Validation MSE is 0.061 and 3.701, respectively.',
      plot: polynomialPlot,
      keys: [
        { label: 'True wave', color: ink.gray, shape: 'dashed' }, { label: 'Degree 3', color: ink.blue },
        { label: 'Degree 11', color: ink.orange }, { label: 'Training points', color: ink.black, shape: 'dot' },
      ],
    },
    'bias-variance': {
      title: 'What repeated fits predict at x = 0.25',
      description: 'The true value is 1.0. Degree 1 fits cluster around 0.36. Degree 3 predictions are close to the truth and fairly tight. Degree 11 predictions are centred near the truth and spread most widely.',
      plot: variancePlot,
      keys: [
        { label: 'Individual fit', color: ink.blue, shape: 'dot' }, { label: 'Mean prediction', color: ink.black },
        { label: 'True value = 1.0', color: ink.orange, shape: 'dashed' },
      ],
      note: 'Fifty points from a seeded rerun of the experiment. Each tick marks the mean of all 2,000 fits for that degree.',
    },
  };

  const chart = $derived(charts[visual]);
  const split = [
    { name: 'Training', count: 12, job: 'Fit all seven curves' },
    { name: 'Validation', count: 30, job: 'Choose degree 3 · MSE 0.061' },
    { name: 'Test', count: 30, job: 'Score degree 3 once · MSE 0.069' },
  ];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const rowsInTest = [[1, 7, 10], [2, 12], [3, 9], [2, 5, 11], [4, 8]];
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
</script>

{#snippet legend(keys: Key[])}
  <ul class="keys" aria-label="Chart legend">
    {#each keys as key (key.label)}
      <li><span class="key" data-shape={key.shape ?? 'line'} style:--key-color={key.color} aria-hidden="true"></span>{key.label}</li>
    {/each}
  </ul>
{/snippet}

{#snippet customerGrid(grouped: boolean)}
  <table class="months">
    <caption>{grouped ? 'Split by customer' : 'Split by row'}</caption>
    <thead><tr><th scope="col"><span class="sr">Customer</span></th>{#each months as month}<th scope="col">{month}</th>{/each}</tr></thead>
    <tbody>
      {#each rowsInTest as testMonths, index}
        <tr>
          <th scope="row">C{index + 1}</th>
          {#each months as month}
            {@const test = grouped ? index === 3 : testMonths.includes(month)}
            <td class:test><span aria-hidden="true">{test ? '●' : '·'}</span><span class="sr">{test ? 'Test' : 'Train'}</span></td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

<div class="illustration" data-visual={visual}>
  {#if chart}
    <p class="visual-title">{chart.title}</p>
    <Plot plot={chart.plot} description={chart.description} />
    {@render legend(chart.keys)}
    {#if chart.note}<p class="visual-note">{chart.note}</p>{/if}
    {#if practice && reveal && visual === 'fit-comparison'}
      <p class="visual-note takeaway">On the three new flats, the line misses by about $67 on average. The curve misses by about $127.</p>
    {/if}
  {:else if visual === 'regression'}
    <p class="visual-title">Fit a line to the five flats</p>
    <RegressionExplorer {practice} {reveal} />
  {:else if visual === 'rent-table'}
    <p class="visual-title">What the model knows on listing day</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users must be able to scroll the data table.) -->
    <div class="table-scroll" role="region" aria-label="Flat data table" tabindex="0">
      <table class="rents">
        <thead>
          <tr><th scope="col">Flat</th><th scope="col">Area</th><th scope="col">Beds</th><th scope="col"><abbr title="Distance from city centre">Dist.</abbr></th><th scope="col" class="late">Agent fee</th><th scope="col" class="target">Rent</th></tr>
        </thead>
        <tbody>
          {#each flats as flat (flat.name)}
            <tr>
              <th scope="row">{flat.name}</th><td>{flat.area} m²</td><td>{flat.bedrooms}</td>
              <td aria-label="Value unavailable">—</td><td class="late"><s>{dollars.format(flat.rent / 2)}</s></td><td class="target">{dollars.format(flat.rent)}</td>
            </tr>
          {/each}
          <tr class="new-flat"><th scope="row">New</th><td>70 m²</td><td>2</td><td>5 km</td><td class="late">After signing</td><td class="target">?</td></tr>
        </tbody>
      </table>
    </div>
    <p class="visual-note">Area, beds, and distance are inputs. Rent is the target. The archive gives distance for the new flat only.</p>
    {#if practice && reveal}<p class="visual-note takeaway">The agent fee and the number of days until letting both become available after listing day.</p>{/if}
  {:else if visual === 'data-split'}
    <p class="visual-title">Three sets, three jobs</p>
    <ol class="splits">
      {#each split as stage (stage.name)}
        <li><span>{stage.name}</span><strong>{stage.count} points</strong><span>{stage.job}</span></li>
      {/each}
    </ol>
  {:else if visual === 'customer-splits'}
    <p class="visual-title">Where each customer’s 12 months go</p>
    <p class="visual-note split-key"><span>· Training row</span><span><b>●</b> Test row</span></p>
    <div class="customer-grids">
      {@render customerGrid(false)}
      {@render customerGrid(true)}
    </div>
    {#if practice && reveal}<p class="visual-note takeaway">The first split shares customers across training and test. The second keeps all of C4’s months together.</p>{/if}
  {/if}
</div>

<style>
  .illustration { min-width: 0; padding: clamp(12px, 3vw, 20px); border: 2px solid var(--off); border-radius: 4px; background: var(--paper); }
  .visual-title { margin: 0 0 10px; font: 800 18px/1.3 var(--font-body); }
  .visual-note { margin: 9px 0 0; color: var(--quiet); font-size: 15px; line-height: 1.45; }
  .takeaway { padding: 11px 14px 8px; background: var(--pale); color: var(--ink); }
  .keys { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; padding: 0; list-style: none; }
  .keys li { display: flex; align-items: center; gap: 6px; font-size: 15px; }
  .key { flex: none; width: 16px; border-top: 3px solid var(--key-color); }
  .key[data-shape='dashed'] { border-top-style: dashed; }
  .key[data-shape='dot'], .key[data-shape='ring'] { width: 10px; height: 10px; border: 2px solid var(--key-color); border-radius: 50%; }
  .key[data-shape='dot'] { background: var(--key-color); }
  .table-scroll { max-width: 100%; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
  .rents { min-width: 400px; }
  .rents th, .rents td { padding: 9px 9px 6px; border-bottom: 1px solid var(--off); text-align: left; white-space: nowrap; }
  .rents thead th { border-bottom: 3px solid var(--ink); }
  .rents .late { color: var(--quiet); }
  .rents .target { background: var(--pale); font-weight: 700; }
  .rents .new-flat { font-weight: 700; }
  .rents abbr { text-decoration: none; }
  .rents tr:last-child > * { border-bottom: 0; }
  .splits { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0; padding: 0; list-style: none; }
  .splits li { display: grid; align-content: start; gap: 3px; padding: 14px 14px 11px; border-top: 6px solid var(--green); background: var(--pale); font-size: 15px; line-height: 1.3; }
  .splits li:nth-child(2) { border-color: var(--blue); }
  .splits li:nth-child(3) { border-color: var(--red); }
  .splits strong { font-size: 20px; }
  .split-key { display: flex; flex-wrap: wrap; gap: 5px 15px; margin: 0 0 7px; }
  .split-key b { color: var(--red); }
  .customer-grids { display: grid; gap: 15px; }
  .months { table-layout: fixed; font-size: 14px; }
  .months caption { margin-bottom: 4px; text-align: left; font-size: 16px; font-weight: 700; }
  .months th, .months td { padding: 5px 0 2px; border: 1px solid var(--paper); text-align: center; }
  .months td { background: var(--pale); }
  .months .test { background: var(--red); color: var(--paper); }
  .sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  @media (max-width: 480px) {
    .splits { grid-template-columns: 1fr; }
    .rents th, .rents td { padding-inline: 6px; font-size: 14px; }
    .rents th.late, .rents .new-flat .late { white-space: normal; }
  }
</style>
