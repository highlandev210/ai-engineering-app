import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReviewedQuestion } from '../../content/answers';
import type { QuestionBlock } from '../../content/schema';
import Question from './Question.svelte';

const block: QuestionBlock = { type: 'question', kind: 'your-turn', prompt: 'Which is a number?', options: ['Cat', 'Seven', 'Blue', 'Soon'] };
const review: ReviewedQuestion = {
  id: 'number',
  prompt: block.prompt,
  correctOption: 'Seven',
  explanation: 'You can count to seven.',
  hints: { Cat: 'A cat is an animal.', Blue: 'Blue is a colour.', Soon: 'Soon is a time.' },
};
const KEY = 'ai-engineering:practice:v1:courses/x/01:number';
const unchecked = "We haven't checked the answer to this one yet. Use the example above to test your choice.";

const open = (reviewed = true) => render(Question, { block, lessonId: 'courses/x/01', review: reviewed ? review : undefined });
const option = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const choose = (name: string) => fireEvent.click(option(name));
const status = () => screen.getByRole('status');

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('a question with a checked answer', () => {
  it('explains a right answer and locks the options', async () => {
    open();
    await choose('Seven');
    expect(status()).toHaveTextContent('Right.');
    expect(status()).toHaveTextContent('You can count to seven.');
    for (const name of block.options) expect(option(name)).toHaveAttribute('aria-disabled', 'true');

    await choose('Cat');
    expect(status()).toHaveTextContent('Right.');
  });

  it('gives a hint after one wrong answer, without the answer', async () => {
    open();
    await choose('Cat');
    expect(status()).toHaveTextContent('A cat is an animal.');
    expect(status()).toHaveTextContent('Try again');
    expect(status()).not.toHaveTextContent('You can count to seven.');
    expect(option('Seven')).toHaveAccessibleName('Seven');
    expect(option('Seven')).not.toHaveAttribute('aria-disabled', 'true');

    await choose('Seven');
    expect(status()).toHaveTextContent('Right.');
  });

  it('does not count the same wrong answer twice', async () => {
    open();
    await choose('Cat');
    await choose('Cat');
    expect(status()).not.toHaveTextContent('You can count to seven.');
  });

  it('shows the answer after two wrong ones', async () => {
    open();
    await choose('Cat');
    await choose('Blue');
    expect(option('Seven')).toHaveAccessibleName('Seven Answer');
    expect(status()).toHaveTextContent('You can count to seven.');
    expect(status()).not.toHaveTextContent('Right.');
    expect(option('Soon')).toHaveAttribute('aria-disabled', 'true');
  });

  it('can be answered again', async () => {
    open();
    await choose('Seven');
    await fireEvent.click(screen.getByRole('button', { name: 'Answer again' }));
    expect(option('Cat')).toHaveFocus();
    expect(status().textContent.trim()).toBe('');
    expect(localStorage.getItem(KEY)).toBeNull();
    await choose('Cat');
    expect(status()).toHaveTextContent('A cat is an animal.');
  });

  it('remembers a right answer', async () => {
    open();
    await choose('Seven');
    expect(localStorage.getItem(KEY)).toBe('Seven');
    cleanup();
    open();
    expect(await screen.findByText('You can count to seven.')).toBeInTheDocument();
    expect(option('Seven')).toHaveAttribute('aria-disabled', 'true');
  });

  it.each(['Cat', 'An option from an old version'])('opens fresh when "%s" was saved', (saved) => {
    localStorage.setItem(KEY, saved);
    open();
    expect(status().textContent.trim()).toBe('');
    for (const name of block.options) expect(option(name)).toHaveAccessibleName(name);
  });

  it('still gives feedback when storage is blocked', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('denied'); });
    open();
    await choose('Seven');
    expect(status()).toHaveTextContent('Right.');
  });

  it.each(['get', 'full'])('keeps the answer for this visit when storage is blocked (%s)', async (how) => {
    if (how === 'get') vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('denied'); });
    else vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    open();
    await choose('Seven');
    cleanup();
    open();
    expect(status()).toHaveTextContent('Right.');
    await fireEvent.click(screen.getByRole('button', { name: 'Answer again' }));
    cleanup();
    open();
    expect(status().textContent.trim()).toBe('');
  });
});

describe('a question without a checked answer', () => {
  it('remembers a choice but never marks it', async () => {
    open(false);
    await choose('Cat');
    expect(status().textContent.trim()).toBe(unchecked);
    expect(option('Cat')).toHaveAttribute('aria-pressed', 'true');

    await choose('Blue');
    expect(option('Cat')).toHaveAttribute('aria-pressed', 'false');
    expect(option('Blue')).toHaveAttribute('aria-pressed', 'true');
    expect(option('Blue')).toHaveAccessibleName('Blue');

    cleanup();
    open(false);
    expect(await screen.findByText(unchecked)).toBeInTheDocument();
    expect(option('Blue')).toHaveAttribute('aria-pressed', 'true');
  });
});
