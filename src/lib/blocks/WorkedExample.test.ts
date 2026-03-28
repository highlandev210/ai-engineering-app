import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import type { ExampleBlock } from '../../content/schema';
import WorkedExample from './WorkedExample.svelte';

const example = (steps: string[], answer?: string): ExampleBlock => ({
  type: 'example', label: 'Example 1.1', title: 'Rent', setup: 'What is the rent?', steps: steps.map((text) => ({ text })), answer,
});
const button = (name: string) => screen.getByRole('button', { name });
// The status region repeats new lines for screen readers, so look at the example itself.
const line = (text: string) => screen.queryByText(text, { selector: '.lines *' });

describe('WorkedExample', () => {
  it('opens one line at a time, then the answer', async () => {
    render(WorkedExample, { block: example(['one', 'two', 'three'], 'four') });
    expect(line('one')).toBeInTheDocument();
    expect(line('two')).not.toBeInTheDocument();

    await fireEvent.click(button('Show next line'));
    expect(line('two')).toBeInTheDocument();
    expect(line('three')).not.toBeInTheDocument();

    await fireEvent.click(button('Show next line'));
    expect(line('three')).toBeInTheDocument();
    expect(line('four')).not.toBeInTheDocument();

    await fireEvent.click(button('Show answer'));
    expect(line('four')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('can show everything at once', async () => {
    render(WorkedExample, { block: example(['one', 'two', 'three'], 'four') });
    await fireEvent.click(button('Show all'));
    for (const text of ['one', 'two', 'three', 'four']) expect(line(text)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('starts from the question when there are no steps', async () => {
    render(WorkedExample, { block: example([], 'four') });
    expect(screen.getByText('What is the rent?')).toBeInTheDocument();
    expect(line('four')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await fireEvent.click(button('Show answer'));
    expect(line('four')).toBeInTheDocument();
  });

  it('has nothing to press when one line is all there is', () => {
    render(WorkedExample, { block: example(['one']) });
    expect(line('one')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('starts fully open on the full page', () => {
    render(WorkedExample, { block: example(['one', 'two'], 'three'), open: true });
    expect(line('three')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps focus in place and reads out new lines', async () => {
    render(WorkedExample, { block: example(['one', 'two'], 'three') });
    const status = screen.getByRole('status');
    expect(status.textContent.trim()).toBe('');

    button('Show next line').focus();
    await fireEvent.click(button('Show next line'));
    expect(button('Show answer')).toHaveFocus();
    expect(status).toHaveTextContent('two');

    await fireEvent.click(button('Show answer'));
    expect(line('three')!.closest('[tabindex="-1"]')).toHaveFocus();
  });

  it('keeps the pressed button on screen as lines push it down', async () => {
    const kept: Element[] = [];
    Element.prototype.scrollIntoView = function () { kept.push(this); };
    render(WorkedExample, { block: example(['one', 'two', 'three']) });
    button('Show next line').focus();
    await fireEvent.click(button('Show next line'));
    expect(kept).toEqual([button('Show next line')]);
  });
});
