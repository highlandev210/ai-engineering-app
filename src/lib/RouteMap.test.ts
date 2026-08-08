import { render, within } from '@testing-library/svelte';
import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { getCollections } from '../content';
import RouteMap from './RouteMap.svelte';
import { route } from './journey';

const modules = getCollections()[0].modules;

// The drawing shows on wide screens and the list on narrow ones; both hold the same links.
describe.each([['drawing', 'svg'], ['list', '.stops']])('the map as a %s', (_, selector) => {
  function open(props: Partial<ComponentProps<typeof RouteMap>> = {}) {
    const { container } = render(RouteMap, { completed: new Set<string>(), ...props });
    const view = within(container.querySelector<HTMLElement>(selector)!);
    const names = () => view.getAllByRole('link').map((link) => link.getAttribute('aria-label'));
    return { view, names };
  }

  it('links to every module before a start is chosen', () => {
    const { view, names } = open();
    expect(view.getAllByRole('link')).toHaveLength(12);
    for (const { title, slug } of modules) {
      expect(view.getByRole('link', { name: title })).toHaveAttribute('href', `#/ai/${slug}`);
    }
    expect(names().some((name) => name?.includes('not on your route'))).toBe(false);
  });

  it('says which modules are off the route', () => {
    const { view, names } = open({ start: 'build' });
    expect(view.getByRole('link', { name: /^Transformers/ })).toHaveAccessibleName('Transformers, not on your route');
    expect(view.getByRole('link', { name: /^Prompting/ })).toHaveAccessibleName('Prompting');
    expect(names().filter((name) => name?.includes('not on your route'))).toHaveLength(6);
  });

  it('marks only the current module', () => {
    const { view } = open({ start: 'learn', here: 'prompting' });
    const current = view.getAllByRole('link').filter((link) => link.hasAttribute('aria-current'));
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAttribute('aria-current', 'step');
    expect(current[0]).toHaveAccessibleName('Prompting, you are here');
    expect(view.getByText('You are here')).toBeInTheDocument();
  });

  it('marks a module finished once its route lessons are done', () => {
    const done = route('tools').filter(({ module }) => module.slug === 'engineering-toolkit').map(({ lesson }) => lesson.id);
    const all = open({ start: 'tools', completed: new Set(done) });
    expect(all.view.getByRole('link', { name: /^Engineering Toolkit/ })).toHaveAccessibleName('Engineering Toolkit, finished');
    expect(all.names().filter((name) => name?.includes('finished'))).toHaveLength(1);
  });

  it('leaves a module unfinished while one route lesson is left', () => {
    const { names } = open({ start: 'tools', completed: new Set(['courses/engineering-toolkit/01']) });
    expect(names().some((name) => name?.includes('finished'))).toBe(false);
  });

  it('names the three lines in words', () => {
    const { view } = open();
    for (const name of ['Green line', 'Red line', 'Blue line']) expect(view.getByText(name)).toBeInTheDocument();
  });
});

it('lists the route in order, then the modules off it', () => {
  const { container } = render(RouteMap, { start: 'build', completed: new Set<string>() });
  const hrefs = [...container.querySelectorAll('.stops a')].map((a) => a.getAttribute('href')!.split('/').at(-1));
  expect(hrefs).toEqual([
    'tokens-embeddings', 'prompting', 'evals', 'search-retrieval', 'ai-agents', 'production-ai',
    'engineering-toolkit', 'classical-ml', 'neural-networks', 'transformers', 'training-tuning', 'inference-serving',
  ]);
  expect(within(container).getByRole('heading', { name: 'Not on your route' })).toBeInTheDocument();
});
