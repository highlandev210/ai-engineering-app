import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { replace, router } from 'svelte-spa-router';
import App from '../App.svelte';
import { getCollections } from '../content';

async function open(path: string) {
  await replace(path);
  render(App);
}

async function openModule(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name });
  heading.closest('details')!.open = true;
}

describe('All lessons', () => {
  it('lists all 12 modules with their lessons', async () => {
    await open('/lessons');
    expect(await screen.findByRole('heading', { level: 1, name: 'All lessons' })).toBeInTheDocument();
    for (const { title } of getCollections()[0].modules) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    }
    await openModule('Classical Machine Learning');
    expect(screen.getByRole('link', { name: /^Data leakage/ })).toHaveAttribute('href', '#/ai/classical-ml/11');
  });

  it('marks lessons that only have Part 1', async () => {
    await open('/lessons');
    await openModule('Neural Networks');
    const short = await screen.findByRole('link', { name: /^Backprop through softmax and cross-entropy/ });
    expect(short).toHaveAccessibleName(/Part 1 only/);
    expect(screen.getByRole('link', { name: /^One neuron/ })).not.toHaveAccessibleName(/Part 1 only/);
  });

  it('finds lessons by words in their text', async () => {
    await open('/lessons?q=kappa');
    const results = await screen.findByRole('list', { name: 'Search results' });
    expect(within(results).getAllByText('Evaluation').length).toBeGreaterThan(0);
    expect(screen.getByRole('searchbox')).toHaveValue('kappa');
  });

  it('copes with odd characters and no match', async () => {
    await open('/lessons');
    await fireEvent.input(await screen.findByRole('searchbox'), { target: { value: '%&#' } });
    expect(await screen.findByText('No lessons match “%&#”')).toBeInTheDocument();
    expect(new URLSearchParams(router.querystring).get('q')).toBe('%&#');

    await fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(router.querystring ?? '').toBe(''));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(await screen.findByRole('heading', { level: 2, name: 'Evaluation' })).toBeInTheDocument();
  });
});
