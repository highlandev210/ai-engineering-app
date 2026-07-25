import { describe, it, expect } from 'vitest';
import {
  currentEntry, findEntry, isShort, lines, moduleCount, moduleLine, nextStep, reachedLabel, route, routeModules, starts,
  type Entry, type StartId,
} from './journey';

const ids = (entries: Entry[]) => entries.map(({ module, lesson }) => `${module.slug}/${lesson.slug}`);
const none = new Set<string>();

describe('starts', () => {
  it('offers three starting points in order of experience', () => {
    expect(starts.map(({ id, line, label }) => [id, line, label])).toEqual([
      ['tools', 'green', "I've never used a terminal"],
      ['learn', 'red', 'I know a little Python'],
      ['build', 'blue', 'I want to build with chat models'],
    ]);
  });
});

describe('route', () => {
  it('builds each route from full lessons only', () => {
    expect(route('tools')).toHaveLength(142);
    expect(route('learn')).toHaveLength(136);
    expect(route('build')).toHaveLength(63);
    for (const { id } of starts) expect(route(id).some(({ lesson }) => isShort(lesson))).toBe(false);
  });

  it('starts and ends each route in the right place', () => {
    const toolkit = ['01', '02', '03', '04', '05', '06'].map((n) => `engineering-toolkit/${n}`);
    expect(ids(route('tools')).slice(0, 7)).toEqual([...toolkit, 'classical-ml/01']);
    expect(ids(route('learn'))[0]).toBe('classical-ml/01');
    expect(ids(route('build')).slice(0, 2)).toEqual(['tokens-embeddings/01', 'prompting/01']);
    for (const { id } of starts) expect(ids(route(id)).at(-1)).toBe('production-ai/15');
  });

  it('follows the lines of the map', () => {
    expect(routeModules('tools')).toEqual([...new Set([...lines.green, ...lines.red, ...lines.blue.slice(1)])]);
    expect(routeModules('learn')).toEqual([...new Set([...lines.red, ...lines.blue.slice(1)])]);
    expect(routeModules('build')).toEqual(lines.blue);
  });
});

describe('nextStep', () => {
  it('steps over short lessons and across modules', () => {
    expect(nextStep('learn', 'courses/neural-networks/06')).toMatchObject({
      kind: 'lesson', entry: { module: { slug: 'neural-networks' }, lesson: { slug: '08' } },
    });
    expect(nextStep('learn', 'courses/neural-networks/09')).toMatchObject({
      kind: 'lesson', entry: { module: { slug: 'tokens-embeddings' }, lesson: { slug: '01' } },
    });
  });

  it('sends only the green route to Python after Toolkit 6', () => {
    expect(nextStep('tools', 'courses/engineering-toolkit/06')).toEqual({ kind: 'python' });
    expect(nextStep('learn', 'courses/engineering-toolkit/06')).toMatchObject({ entry: { lesson: { slug: '07' } } });
  });

  it('ends at the map', () => {
    expect(nextStep('learn', 'courses/production-ai/15')).toEqual({ kind: 'map', finished: true });
    expect(nextStep('learn', 'courses/engineering-toolkit/11')).toEqual({ kind: 'map', finished: false });
  });

  it('carries on through a module that is off the route', () => {
    expect(nextStep('build', 'courses/transformers/03')).toMatchObject({ entry: { lesson: { slug: '05' } } });
  });
});

describe('currentEntry', () => {
  const at = (last: string, done: string[], start: StartId = 'learn') =>
    currentEntry(start, last, new Set(done))?.lesson.id;

  it('finds where to continue', () => {
    expect(at('', [])).toBe('courses/classical-ml/01');
    expect(at('', [], 'build')).toBe('courses/tokens-embeddings/01');
    expect(at('courses/classical-ml/04', [])).toBe('courses/classical-ml/04');
    expect(at('courses/classical-ml/04', ['courses/classical-ml/04'])).toBe('courses/classical-ml/05');
  });

  it('keeps someone in a full lesson they opened off the route', () => {
    expect(at('courses/engineering-toolkit/08', [])).toBe('courses/engineering-toolkit/08');
  });

  it('moves past a short lesson', () => {
    expect(at('courses/neural-networks/07', [])).toBe('courses/neural-networks/08');
  });

  it('goes back for lessons skipped earlier, then ends', () => {
    const all = route('learn').map(({ lesson }) => lesson.id);
    expect(at('courses/production-ai/15', all.slice(1))).toBe('courses/classical-ml/01');
    expect(at('courses/production-ai/15', all)).toBeUndefined();
  });

  it('ignores a last lesson that no longer exists', () => {
    expect(at('courses/statistics/03', [])).toBe('courses/classical-ml/01');
  });
});

describe('moduleCount', () => {
  it('counts only lessons on the route', () => {
    expect(moduleCount('build', 'tokens-embeddings', new Set(['courses/tokens-embeddings/01']))).toEqual({ done: 1, total: 1 });
    expect(moduleCount('tools', 'engineering-toolkit', none)).toEqual({ done: 0, total: 6 });
    expect(moduleCount('learn', 'neural-networks', none)).toEqual({ done: 0, total: 8 });
  });

  it('counts every full lesson of a module off the route', () => {
    expect(moduleCount('learn', 'engineering-toolkit', none)).toEqual({ done: 0, total: 11 });
  });
});

it('finds a lesson by id', () => {
  expect(findEntry('courses/evals/03')?.module.title).toBe('Evaluation');
  expect(findEntry('courses/evals/99')).toBeUndefined();
});

describe('reachedLabel', () => {
  const lesson = findEntry('courses/classical-ml/01')!.lesson;

  it('names the first part still to do', () => {
    expect(reachedLabel(lesson, [])).toBe('Part 1 of 4');
    expect(reachedLabel(lesson, ['1', '2'])).toBe('Part 3 of 4');
    expect(reachedLabel(lesson, ['street', '2'])).toBe('Part 1 of 4');
  });

  it('says when only the stops after the parts are left', () => {
    expect(reachedLabel(lesson, ['1', '2', '3', '4'])).toBe('All 4 parts done');
  });
});

it('draws each module on one line', () => {
  expect(['engineering-toolkit', 'classical-ml', 'tokens-embeddings', 'prompting', 'evals', 'production-ai'].map(moduleLine))
    .toEqual(['green', 'red', 'red', 'red', 'blue', 'blue']);
});
