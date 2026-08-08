<script lang="ts">
  import { modelFor } from './figures/classicalML';
  import { litHomes } from './street';

  let perSquareMetre = $state(10);
  let base = $state(800);

  const homes = $derived(modelFor(perSquareMetre, base).rows);
  const lit = $derived(litHomes(perSquareMetre, base));
  const count = $derived(lit.filter(Boolean).length);
  const dollars = (amount: number) => `$${amount.toLocaleString('en-US')}`;
  /** Taller buildings are bigger homes. */
  const floors = (area: number) => Array.from({ length: area / 10 - 2 }, (_, i) => i);
</script>

<h2 tabindex="-1">Light up the street</h2>
<p class="lead">
  Your two dials guess each home’s rent from its floor area. Get within $150 of the real rent and the lights come on.
</p>

<div class="night">
  <ul aria-label="The five homes">
    {#each homes as home, i (home.name)}
      <li class={{ lit: lit[i] }}>
        <div class="building" aria-hidden="true">
          {#each floors(home.area) as floor (floor)}<span><i></i><i></i></span>{/each}
        </div>
        <p class="name"><span class="sr">Home {home.name}, </span>{home.area} m²</p>
        <p><span class="label">Guess</span> {dollars(home.estimate)}</p>
        <p><span class="label">Rent</span> {dollars(home.rent)}</p>
        <p class="state">{lit[i] ? 'Lit' : 'Dark'}</p>
      </li>
    {/each}
  </ul>
</div>

<p class="result" role="status">
  {count === 5 ? 'All five are lit. You just fitted a model.' : `${count} of 5 homes lit. Keep turning the dials.`}
</p>

<div class="dials">
  <label>
    <span>Rent per square metre <b>{dollars(perSquareMetre)}</b></span>
    <input type="range" min="10" max="30" step="1" bind:value={perSquareMetre} aria-valuetext={dollars(perSquareMetre)} />
  </label>
  <label>
    <span>Starting amount <b>{dollars(base)}</b></span>
    <input type="range" min="0" max="1000" step="50" bind:value={base} aria-valuetext={dollars(base)} />
  </label>
</div>

<style>
  h2 { margin: 0; font-size: clamp(28px, 4vw, 40px); }
  h2:focus { outline: none; }
  .lead { margin: 10px 0 0; }
  .night { margin-top: 26px; padding: 26px clamp(8px, 3vw, 28px) 18px; background: var(--ink); color: var(--paper); }
  ul {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0 clamp(6px, 2vw, 22px);
    align-items: end;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li { font-size: 15px; line-height: 1.3; font-variant-numeric: tabular-nums; }
  .building { display: grid; gap: 7px; padding: 12px 18%; border: 3px solid var(--paper); border-bottom-width: 8px; }
  .building span { display: flex; justify-content: space-between; }
  i {
    width: 34%;
    height: 12px;
    border: 2px solid #8fa0bd;
    transition: background-color 200ms var(--ease-out), border-color 200ms var(--ease-out);
  }
  .lit i { border-color: var(--here); background: var(--here); }
  li p { margin: 6px 0 0; }
  li .name { margin-top: 10px; font-weight: 800; }
  .label { display: block; font-size: 14px; }
  .state { font-weight: 800; }
  .lit .state { color: var(--here); }
  .result { margin: 18px 0 0; font-size: 20px; font-weight: 700; }
  .dials {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    gap: 10px 32px;
    margin-top: 12px;
  }
  label { display: grid; font-weight: 600; }
  label span { display: flex; justify-content: space-between; gap: 12px; }
  b { font-variant-numeric: tabular-nums; }
  input { width: 100%; min-height: 44px; margin: 0; accent-color: var(--ink); cursor: pointer; }
</style>
