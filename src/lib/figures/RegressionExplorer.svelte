<script lang="ts">
  import Plot from './Plot.svelte';
  import { modelFor, regressionPlot } from './classicalML';

  let { practice = false, reveal = false }: { practice?: boolean; reveal?: boolean } = $props();
  let slope = $state(25);
  let intercept = $state(200);
  const model = $derived(modelFor(slope, intercept));
  const chart = $derived(regressionPlot(slope, intercept, reveal));
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const squared = new Intl.NumberFormat('en-US');

  function setLine(nextSlope: number, nextIntercept: number) {
    slope = nextSlope;
    intercept = nextIntercept;
  }
</script>

<Plot
  plot={chart}
  description={`Rent against floor area for five flats. Orange segments show residuals from the line ${slope} times area plus ${intercept}. Mean squared error ${squared.format(model.mse)} dollars squared. ${reveal ? 'The hollow marker shows the mean flat at 66 square metres and $1,820.' : ''}`}
/>

<ul class="legend" aria-label="Chart legend">
  <li><span class="key dot" aria-hidden="true"></span> Actual rent</li>
  <li><span class="key" aria-hidden="true"></span> Predicted rent</li>
  <li><span class="key residual" aria-hidden="true"></span> Residual</li>
  {#if reveal}<li><span class="key ring" aria-hidden="true"></span> Mean flat</li>{/if}
</ul>

<div class="experiment">
  <div class="experiment-summary">
    <p><span>Prediction</span><strong>{slope} × area + {intercept}</strong></p>
    <p><span>Mean squared error</span><strong data-mse>{squared.format(model.mse)} <small>$²</small></strong></p>
  </div>
  <div class="sliders">
    <label>
      <span>Slope <b>{dollars.format(slope)} / m²</b></span>
      <input type="range" min="10" max="32" step="1" bind:value={slope} aria-label="Slope in dollars per square metre" />
    </label>
    <label>
      <span>Intercept <b>{dollars.format(intercept)}</b></span>
      <input type="range" min="0" max="1000" step="10" bind:value={intercept} aria-label="Intercept in dollars" />
    </label>
  </div>
  <div class="experiment-actions">
    <button type="button" onclick={() => setLine(25, 200)}>Reset line</button>
    {#if !practice || reveal}<button type="button" onclick={() => setLine(20, 500)}>Show best fit</button>{/if}
  </div>
</div>

<details class="residual-data">
  <summary>Predictions and residuals</summary>
  <table>
    <thead><tr><th scope="col">Flat</th><th scope="col">Actual</th><th scope="col">Predicted</th><th scope="col">Residual</th></tr></thead>
    <tbody>
      {#each model.rows as row (row.name)}
        <tr>
          <th scope="row">{row.name}</th>
          <td>{dollars.format(row.rent)}</td>
          <td>{dollars.format(row.estimate)}</td>
          <td>{dollars.format(row.residual)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</details>

<style>
  .legend { display: flex; flex-wrap: wrap; gap: 5px 16px; margin: 0 0 14px; padding: 0; list-style: none; }
  .legend li { display: inline-flex; gap: 6px; align-items: center; font-size: 15px; }
  .key { width: 16px; border-top: 3px solid var(--blue); }
  .key.residual { border-color: #b84a00; }
  .key.dot, .key.ring { width: 10px; height: 10px; border: 2px solid var(--ink); border-radius: 50%; background: var(--ink); }
  .key.ring { background: transparent; border-color: #b84a00; }
  .experiment { padding: clamp(14px, 3vw, 20px); background: var(--pale); }
  .experiment-summary, .sliders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 24px; }
  .experiment-summary p { display: grid; gap: 2px; margin: 0; line-height: 1.25; }
  .experiment-summary p > span { font-size: 15px; font-weight: 600; }
  .experiment-summary strong { font-size: clamp(17px, 3.4vw, 22px); font-variant-numeric: tabular-nums; }
  .experiment-summary small { font-size: 15px; }
  .sliders { margin-top: 18px; }
  label { display: grid; gap: 2px; font-size: 15px; line-height: 1.3; }
  label > span { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 3px 8px; }
  input { width: 100%; min-height: 44px; margin: 0; accent-color: var(--ink); cursor: pointer; }
  .experiment-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  button {
    min-height: 44px;
    padding: 5px 14px 2px;
    border: 2px solid var(--ink);
    border-radius: 4px;
    background: var(--paper);
    color: var(--ink);
    font: 700 16px/1.2 var(--font-body);
    cursor: pointer;
  }
  button:active { background: var(--pale); }
  .residual-data { font-size: 15px; }
  summary { min-height: 44px; padding: 13px 0 7px; color: var(--blue); font-size: 16px; font-weight: 700; cursor: pointer; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { padding: 8px 4px 5px; text-align: right; border-bottom: 1px solid var(--off); }
  thead th { border-bottom: 3px solid var(--ink); }
  th:first-child { text-align: left; }
  @media (max-width: 460px) { .sliders { grid-template-columns: minmax(0, 1fr); gap: 7px; } }
</style>
