import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import { replace, router } from 'svelte-spa-router';
import App from '../App.svelte';

describe('routing', () => {
  it('renders a lesson at its hash route', async () => {
    await replace('/ai/classical-ml/07');
    render(App);
    expect(await screen.findByText('Cross-validation and tuning')).toBeInTheDocument();
  });

  it('resumes at the next lesson when the last one is complete', async () => {
    await replace('/ai/classical-ml/01?part=recap');
    render(App);
    await fireEvent.click(await screen.findByRole('button', { name: 'Finish lesson' }));
    await replace('/');

    const resume = await screen.findByRole('link', { name: 'Continue' });
    expect(resume).toHaveAttribute('href', '#/ai/classical-ml/02');
  });

  it.each([
    ['/library?track=ai&q=transformers', '/lessons', 'q=transformers'],
    ['/search?q=a%26b', '/lessons', 'q=a%26b'],
    ['/search', '/lessons', ''],
    ['/ai', '/lessons', ''],
    ['/paths', '/', ''],
  ])('sends %s to its replacement', async (from, location, query) => {
    await replace(from);
    render(App);
    await waitFor(() => expect(router.location).toBe(location));
    expect(router.querystring ?? '').toBe(query);
  });

  it.each(['/nowhere', '/nowhere/at/all/really'])('offers a way back from %s', async (path) => {
    await replace(path);
    render(App);
    expect(await screen.findByRole('heading', { name: 'This page isn’t on the map' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the map' })).toHaveAttribute('href', '#/');
  });

  it('has two main places and names the open lesson', async () => {
    await replace('/ai/classical-ml/02');
    render(App);
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual(['Map', 'All lessons']);
    expect(await screen.findByRole('link', { name: 'Classical Machine Learning, lesson 2' })).toHaveAttribute('href', '#/ai/classical-ml');
  });
});
