import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pop, replace, router } from 'svelte-spa-router';
import App from '../App.svelte';

const network = vi.hoisted(() => ({ down: false }));
vi.mock('../content', async (original) => {
  const content = await original<typeof import('../content')>();
  return {
    ...content,
    loadLesson: (id: string) => (network.down ? Promise.reject(new Error('offline')) : content.loadLesson(id)),
  };
});
afterEach(async () => {
  network.down = false;
  // jsdom follows a clicked link a moment later. Let it, so it can't move the next test's page.
  await new Promise((done) => setTimeout(done));
});

const KEY = 'ai-engineering-app-v1';
const saved = () => JSON.parse(localStorage.getItem(KEY)!);
const ML = 'courses/classical-ml';

async function open(path: string, progress: object = {}) {
  localStorage.setItem(KEY, JSON.stringify(progress));
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
  await replace(path);
  render(App);
}
const heading = (name: string, level = 2) => screen.findByRole('heading', { level, name });
const rail = async () => within(await screen.findByRole('navigation', { name: 'Stops in this lesson' }));
const part = () => new URLSearchParams(router.querystring).get('part');

describe('one stop at a time', () => {
  it('opens on the title, introduction and Part 1 only', async () => {
    await open('/ai/classical-ml/02');
    expect(await heading('Linear regression', 1)).toBeInTheDocument();
    expect(await screen.findByText(/You need the five flats from/)).toBeInTheDocument();
    expect(screen.getByText('Part 1', { selector: 'p' })).toBeInTheDocument();
    expect(screen.queryByText('Part 2', { selector: 'p' })).not.toBeInTheDocument();
    expect(document.title).toBe('Linear regression | AI Engineering');
  });

  it('moves on without an answer, keeps the place, and moves focus', async () => {
    await open('/ai/classical-ml/01?part=1');
    await fireEvent.click(await screen.findByRole('link', { name: 'Go to part 2' }));
    const next = await heading('A model is a function with numbers to fill in');
    expect(part()).toBe('2');
    expect(saved().stops[`${ML}/01`]).toEqual(['1']);
    await waitFor(() => expect(next).toHaveFocus());
    expect(screen.queryByRole('heading', { level: 2, name: 'Features and a label' })).not.toBeInTheDocument();
  });

  it('goes back to the stop before with the browser’s Back', async () => {
    await open('/ai/classical-ml/02');
    await waitFor(() => expect(part()).toBe('1'));
    await fireEvent.click(await screen.findByRole('link', { name: 'Go to part 2' }));
    await waitFor(() => expect(part()).toBe('2'));
    await pop();
    await waitFor(() => expect(part()).toBe('1'));
    expect(await screen.findByText('Part 1', { selector: 'p' })).toBeInTheDocument();
  });

  it('marks a stop done when someone moves on with the stop list', async () => {
    await open('/ai/classical-ml/02?part=1');
    const links = (await rail()).getAllByRole('link');
    await fireEvent.click(links[2]);
    await waitFor(() => expect(part()).toBe('3'));
    await waitFor(() => expect(saved().stops[`${ML}/02`]).toEqual(['1']));
    await fireEvent.click((await rail()).getAllByRole('link')[0]);
    await waitFor(() => expect(part()).toBe('1'));
    expect(saved().stops[`${ML}/02`]).toEqual(['1']);
  });

  it.each([
    ['3', 'Go to part 4'],
    ['4', 'Go to Check yourself'],
    ['check', 'Go to the recap'],
  ])('names the way on from stop %s', async (key, name) => {
    await open(`/ai/classical-ml/01?part=${key}`);
    expect(await screen.findByRole('link', { name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Finish lesson' })).not.toBeInTheDocument();
  });

  it('lists the stops, with the open one and the finished ones marked', async () => {
    await open('/ai/classical-ml/01?part=2', { stops: { [`${ML}/01`]: ['1'] } });
    const links = (await rail()).getAllByRole('link');
    expect(links.map((link) => link.textContent.trim())).toEqual([
      'Light up the street', 'Features and a label, done', 'A model is a function with numbers to fill in', 'Two kinds of answer',
      'New rows are the test', 'Check yourself', 'What to remember',
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([null, null, 'step', null, null, null, null]);
    expect(links[3]).toHaveAttribute('href', '#/ai/classical-ml/01?part=3');
  });

  it('opens the first unfinished stop for a bad or missing part', async () => {
    await open('/ai/classical-ml/01?part=9', { stops: { [`${ML}/01`]: ['1', '2'] } });
    expect(await heading('Two kinds of answer')).toBeInTheDocument();
    await waitFor(() => expect(part()).toBe('3'));
  });

  it('still opens older links to a part', async () => {
    await open('/ai/classical-ml/01#part-2');
    expect(await heading('A model is a function with numbers to fill in')).toBeInTheDocument();
  });

  it('goes to a part from the recap', async () => {
    await open('/ai/classical-ml/01?part=recap');
    await heading('What to remember');
    await fireEvent.click(within(screen.getByRole('article')).getByRole('link', { name: /Part 3/ }));
    expect(await heading('Two kinds of answer')).toBeInTheDocument();
  });

  it('shows a lesson finished before the redesign as done, from Part 1', async () => {
    await open('/ai/classical-ml/01', { completed: [`${ML}/01`] });
    expect(await heading('Features and a label')).toBeInTheDocument();
    for (const link of (await rail()).getAllByRole('link')) expect(link.textContent).toMatch(/, done$/);
  });
});

describe('the street warm-up', () => {
  it('opens first for a newcomer and can be skipped', async () => {
    await open('/ai/classical-ml/01');
    expect(await heading('Light up the street')).toBeInTheDocument();
    expect(screen.getByText('2 of 5 homes lit. Keep turning the dials.')).toBeInTheDocument();
    expect(screen.queryByText(/Five flats were let last month/)).not.toBeInTheDocument();
    await fireEvent.click(screen.getByRole('link', { name: 'Go to part 1' }));
    expect(await heading('Learning a function from examples', 1)).toBeInTheDocument();
    expect(await screen.findByText(/Features in, a label out/)).toBeInTheDocument();
    expect(await heading('Features and a label')).toHaveFocus();
  });

  it('is not offered again after leaving it with the stop list', async () => {
    await open('/ai/classical-ml/01');
    await heading('Light up the street');
    await fireEvent.click((await rail()).getByRole('link', { name: 'Features and a label' }));
    await heading('Features and a label');
    await replace('/');
    await replace('/ai/classical-ml/01');
    expect(await heading('Features and a label')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Light up the street' })).not.toBeInTheDocument();
  });

  it('lights all five homes at the best setting', async () => {
    await open('/ai/classical-ml/01?part=street');
    await fireEvent.input(await screen.findByRole('slider', { name: /Rent per square metre/ }), { target: { value: '20' } });
    await fireEvent.input(screen.getByRole('slider', { name: /Starting amount/ }), { target: { value: '500' } });
    expect(screen.getByRole('status')).toHaveTextContent('All five are lit. You just fitted a model.');
    const homes = within(screen.getByRole('list', { name: 'The five homes' })).getAllByRole('listitem');
    expect(homes[0]).toHaveTextContent(/Home A.*40 m².*Guess.*\$1,300.*Rent.*\$1,350.*Lit/);
  });

  it('is only in the first lesson, and not on the full page', async () => {
    await open('/ai/classical-ml/02');
    await heading('Linear regression', 1);
    expect(screen.queryByText('Light up the street')).not.toBeInTheDocument();
    await open('/ai/classical-ml/01', { view: 'page' });
    expect((await screen.findAllByRole('heading', { name: 'Features and a label' })).length).toBeGreaterThan(0);
    expect(screen.queryByText('Light up the street')).not.toBeInTheDocument();
  });
});

describe('finishing a lesson', () => {
  it('completes it and points to the next stop', async () => {
    await open('/ai/classical-ml/02?part=recap', { start: 'learn' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Finish lesson' }));
    expect(saved().completed).toEqual([`${ML}/02`]);
    expect(await heading('What to remember')).toBeInTheDocument();
    const next = screen.getByRole('link', { name: 'Training, validation and test sets' });
    expect(next).toHaveAttribute('href', '#/ai/classical-ml/03');
    expect(next).toHaveClass('button');
    expect(screen.getByRole('heading', { name: 'Lesson done' })).toHaveFocus();
  });

  it('stays on the last stop when it was opened without a part', async () => {
    const stops = { [`${ML}/02`]: ['1', '2', '3', '4', 'check'] };
    await open('/ai/classical-ml/02', { start: 'learn', stops });
    await fireEvent.click(await screen.findByRole('button', { name: 'Finish lesson' }));
    expect(await heading('What to remember')).toBeInTheDocument();
  });

  it('sends the green route to Python after Toolkit 6', async () => {
    await open('/ai/engineering-toolkit/06?part=recap', { start: 'tools' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Finish lesson' }));
    await fireEvent.click(screen.getByRole('link', { name: 'A little Python' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'The next line needs a little Python' })).toBeInTheDocument();
    expect(router.location).toBe('/python');
    expect(screen.getByRole('link', { name: /Python tutorial/ })).toHaveAttribute('href', 'https://docs.python.org/3/tutorial/');
    expect(screen.getByRole('link', { name: /Learning a function from examples/ })).toHaveAttribute('href', '#/ai/classical-ml/01');
  });

  it('returns to the map at the end of the route', async () => {
    await open('/ai/production-ai/15?part=recap', { start: 'build' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Finish lesson' }));
    expect(screen.getByRole('link', { name: 'Back to the map' })).toHaveAttribute('href', '#/');
  });
});

describe('a lesson with only Part 1', () => {
  it('says so and can still be finished', async () => {
    await open('/ai/neural-networks/07');
    expect(await screen.findByText(/The rest of this lesson isn't available here\./)).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Finish lesson' }));
    expect(saved().completed).toEqual(['courses/neural-networks/07']);
  });
});

describe('the full page', () => {
  it('shows every stop, can be marked complete, and is remembered', async () => {
    await open('/ai/classical-ml/01');
    await fireEvent.click(await screen.findByRole('button', { name: 'Show full page' }));
    for (const title of ['Features and a label', 'Two kinds of answer', 'What to remember']) {
      expect(await heading(title)).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'Show next line' })).not.toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Mark complete' }));
    expect(saved()).toMatchObject({ view: 'page', completed: [`${ML}/01`] });

    await replace('/ai/classical-ml/02');
    expect(await heading('Linear regression', 1)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Mark complete' })).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Show one stop at a time' }));
    expect(screen.queryByRole('button', { name: 'Mark complete' })).not.toBeInTheDocument();
  });

  it('scrolls to the part in the address', async () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function () { scrolled.push(this.getAttribute('data-stop') ?? ''); };
    await open('/ai/classical-ml/01?part=3', { view: 'page' });
    await waitFor(() => expect(scrolled).toEqual(['3']));
    // The same part again: the address stays the same, but the page should still go there.
    await fireEvent.click((await rail()).getByRole('link', { name: 'Two kinds of answer' }));
    await waitFor(() => expect(scrolled).toEqual(['3', '3']));
  });
});

describe('when something is wrong', () => {
  it('offers a way back from an unknown lesson', async () => {
    await open('/ai/evals/99');
    expect(await screen.findByRole('heading', { name: 'This page isn’t on the map' })).toBeInTheDocument();
  });

  it('can try again when a lesson does not load', async () => {
    network.down = true;
    await open('/ai/classical-ml/01');
    expect(await screen.findByText("This lesson didn't load.")).toBeInTheDocument();
    network.down = false;
    await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await heading('Light up the street')).toBeInTheDocument();
  });
});
