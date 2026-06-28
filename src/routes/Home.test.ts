import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { replace, router } from 'svelte-spa-router';
import App from '../App.svelte';
import { route } from '../lib/journey';

const KEY = 'ai-engineering-app-v1';
const saved = () => JSON.parse(localStorage.getItem(KEY)!);

/** Open the map with this much saved, the way another tab's save arrives. */
async function open(progress: object = {}) {
  localStorage.setItem(KEY, JSON.stringify(progress));
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
  await replace('/');
  return render(App);
}
const choices = () => ["I've never used a terminal", 'I know a little Python', 'I want to build with chat models']
  .map((name) => screen.getByRole('button', { name }));

describe('a first visit', () => {
  it('asks where to start, with nothing chosen', async () => {
    await open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Where are you getting on?' })).toBeInTheDocument();
    for (const choice of choices()) expect(choice).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: 'Start here' })).not.toBeInTheDocument();
  });

  it('shows the first lesson for a choice, then opens it', async () => {
    await open();
    await fireEvent.click(await screen.findByRole('button', { name: 'I know a little Python' }));
    expect(screen.getByRole('button', { name: 'I know a little Python' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Learning a function from examples' })).toBeInTheDocument();

    await fireEvent.click(screen.getByRole('button', { name: 'Start here' }));
    await waitFor(() => expect(router.location).toBe('/ai/classical-ml/01'));
    expect(saved().start).toBe('learn');
  });

  it('redraws the map for a choice but saves nothing until it is used', async () => {
    await open();
    await fireEvent.click(await screen.findByRole('button', { name: 'I want to build with chat models' }));
    expect(screen.getAllByRole('link', { name: 'Transformers, not on your route' }).length).toBeGreaterThan(0);
    expect(saved().start ?? '').toBe('');
  });
});

describe('a returning visit', () => {
  it('continues for someone who never chose a start', async () => {
    await open({ completed: [], lastRead: 'courses/classical-ml/04' });
    expect(await screen.findByRole('heading', { name: 'Regularisation with L1 and L2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '#/ai/classical-ml/04');
    expect(screen.getAllByRole('link', { name: /^Classical Machine Learning, you are here/ }).length).toBeGreaterThan(0);
  });

  it('shows the part they reached', async () => {
    await open({ lastRead: 'courses/classical-ml/01', start: 'learn', stops: { 'courses/classical-ml/01': ['1', '2'] } });
    expect(await screen.findByText(/Part 3 of 4/)).toBeInTheDocument();
  });

  it('names no part for someone who reads whole lessons', async () => {
    await open({ start: 'learn', view: 'page' });
    expect(await screen.findByText(/Classical Machine Learning, lesson 1\./)).toBeInTheDocument();
    expect(screen.queryByText(/Part \d of/)).not.toBeInTheDocument();
  });

  it('changes the start without losing finished lessons', async () => {
    await open({ completed: ['courses/classical-ml/01'], lastRead: 'courses/classical-ml/01', start: 'learn' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Change where I started' }));
    expect(choices().map((choice) => choice.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);

    await fireEvent.click(screen.getByRole('button', { name: "I've never used a terminal" }));
    expect(saved().start).toBe('learn');
    await fireEvent.click(screen.getByRole('button', { name: 'Use this route' }));
    expect(saved()).toMatchObject({ start: 'tools', completed: ['courses/classical-ml/01'] });
    expect(await screen.findByRole('link', { name: 'Continue' })).toBeInTheDocument();
  });

  it('marks the end of the route', async () => {
    const all = route('build').map(({ lesson }) => lesson.id);
    await open({ completed: all, lastRead: all.at(-1), start: 'build' });
    const heading = await screen.findByRole('heading', { name: 'You’ve reached the end of the line' });
    expect(within(heading.closest('section')!).getByRole('link', { name: 'See all lessons' })).toHaveAttribute('href', '#/lessons');
    expect(screen.queryByRole('link', { name: 'Continue' })).not.toBeInTheDocument();
  });
});
