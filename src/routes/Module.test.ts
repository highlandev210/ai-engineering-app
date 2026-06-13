import { render, screen, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { getModule } from '../content';
import { progress } from '../lib/progress';
import Module from './Module.svelte';

const KEY = 'ai-engineering-app-v1';
function open(module: string, saved: object = {}) {
  localStorage.setItem(KEY, JSON.stringify(saved));
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
  render(Module, { params: { collection: 'ai', module } });
}
const rows = () => within(screen.getByRole('list', { name: 'Lessons' })).getAllByRole('listitem');

describe('a module page', () => {
  it('lists every lesson in order', () => {
    open('neural-networks');
    expect(screen.getByRole('heading', { level: 1, name: 'Neural Networks' })).toBeInTheDocument();
    const links = rows().map((row) => within(row).getByRole('link'));
    expect(links.map((link) => link.textContent)).toEqual(getModule('ai', 'neural-networks')!.lessons.map(({ title }) => title));
    expect(links[9]).toHaveAttribute('href', '#/ai/neural-networks/10');
  });

  it('marks the lessons that only have Part 1', () => {
    open('neural-networks');
    const short = rows().flatMap((row, i) => (within(row).queryByText('Part 1 only') ? [i + 1] : []));
    expect(short).toEqual([7, 10]);
  });

  it('says what a lesson needs', () => {
    open('neural-networks');
    expect(within(rows()[0]).getByText('You need to multiply and add, and to read a little Python.')).toBeInTheDocument();
  });

  it('shows what is done and where the learner is', () => {
    open('neural-networks', { completed: ['courses/neural-networks/01'], lastRead: 'courses/neural-networks/02', start: 'learn' });
    expect(within(rows()[0]).getByText('Done')).toBeInTheDocument();
    expect(within(rows()[1]).getByText('You are here')).toBeInTheDocument();
    expect(screen.getAllByText('Done')).toHaveLength(1);
    expect(screen.getAllByText('You are here')).toHaveLength(1);
    expect(screen.getByText('1 of 8 lessons done')).toBeInTheDocument();
  });

  it('counts full lessons only', () => {
    open('neural-networks', { completed: ['courses/neural-networks/07'] });
    expect(screen.getByText('0 of 8 lessons done')).toBeInTheDocument();
  });

  it('says when the count covers only the route', () => {
    open('engineering-toolkit', { start: 'tools' });
    expect(screen.getByText('0 of 6 lessons done on your route')).toBeInTheDocument();
  });

  it('shows nobody as here before they have started', () => {
    open('classical-ml');
    expect(progress.isComplete('courses/classical-ml/01')).toBe(false);
    expect(screen.queryByText('You are here')).not.toBeInTheDocument();
  });

  it('offers a way back from an unknown module', () => {
    open('astrology');
    expect(screen.getByRole('heading', { name: 'This page isn’t on the map' })).toBeInTheDocument();
  });
});
