import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import BlockRenderer from './BlockRenderer.svelte';
import type { Block } from '../../content/schema';

describe('BlockRenderer', () => {
  it('gives "In interviews" and "On the job" headings of their own', () => {
    render(BlockRenderer, { props: { block: { type: 'prose', text: 'In interviews\nSay what one row is.\nOn the job\nOn the job you see tables.' } } });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['In interviews', 'On the job']);
    expect(screen.getByText('On the job you see tables.').tagName).toBe('P');
  });

  it('renders an example block: every step and the answer', async () => {
    const block: Block = {
      type: 'example',
      label: 'Example 1.1',
      title: 'A worked example',
      steps: [{ text: 'alpha = 1' }, { text: 'beta = 2' }],
      answer: 'the result is 3',
    };
    render(BlockRenderer, { props: { block } });
    await fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(screen.getByText(/alpha = 1/)).toBeInTheDocument();
    expect(screen.getByText(/beta = 2/, { selector: 'li' })).toBeInTheDocument();
    expect(screen.getByText(/the result is 3/, { selector: 'p' })).toBeInTheDocument();
  });

  it('renders a question block with its prompt and four options', () => {
    const block: Block = {
      type: 'question',
      kind: 'your-turn',
      prompt: 'Which one?',
      options: ['first', 'second', 'third', 'fourth'],
    };
    render(BlockRenderer, { props: { block } });
    expect(screen.getByText('Which one?')).toBeInTheDocument();
    for (const o of ['first', 'second', 'third', 'fourth']) {
      expect(screen.getByText(o)).toBeInTheDocument();
    }
  });

  it('renders a remember block with part links, summaries, and cheat sheet', () => {
    const block: Block = {
      type: 'remember',
      parts: [
        {
          part: 1,
          title: 'Features and a label',
          summary: 'Features are inputs, label is prediction target.',
        },
        {
          part: 2,
          title: 'A model is a function',
          summary: 'Parameters are fitted to examples.',
        },
      ],
      cheatSheet: [
        {
          heading: 'KEY CONCEPTS',
          points: ['Supervised learning uses labels', 'Fitting minimizes loss'],
        },
      ],
    };
    render(BlockRenderer, { props: { block } });
    expect(screen.getByText('Part 1')).toBeInTheDocument();
    expect(screen.getByText('Features and a label')).toBeInTheDocument();
    expect(screen.getByText(/Features are inputs/)).toBeInTheDocument();
    expect(screen.getByText('Part 2')).toBeInTheDocument();
    expect(screen.getByText('A model is a function')).toBeInTheDocument();
    expect(screen.getByText('KEY CONCEPTS')).toBeInTheDocument();
    expect(screen.getByText('Supervised learning uses labels')).toBeInTheDocument();
  });

  it('sends recap links to the page instead of scrolling', async () => {
    const block: Block = {
      type: 'remember',
      parts: [{ part: 2, title: 'A model is a function', summary: 'Parameters are fitted.' }],
    };
    const onpart = vi.fn();
    render(BlockRenderer, { props: { block, onpart } });
    await fireEvent.click(screen.getByRole('link', { name: /Part 2/ }));
    expect(onpart).toHaveBeenCalledExactlyOnceWith(2);
  });
});
