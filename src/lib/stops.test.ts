import { beforeAll, describe, expect, it } from 'vitest';
import { getCollections, loadLesson } from '../content';
import type { Lesson } from '../content/schema';
import { buildStops, openingStop, readStopAddress, type Stop } from './stops';

let lessons: Lesson[];
beforeAll(async () => {
  const ids = getCollections().flatMap((c) => c.modules.flatMap((m) => m.lessons.map(({ id }) => id)));
  lessons = await Promise.all(ids.map(async (id) => (await loadLesson(id))!));
});
const stopsOf = (id: string) => buildStops(lessons.find((lesson) => lesson.id === id)!);
const keys = (id: string) => stopsOf(id).map(({ key }) => key);

describe('buildStops', () => {
  it('keeps every block of every lesson, in order', () => {
    expect(lessons).toHaveLength(176);
    for (const lesson of lessons) expect(buildStops(lesson).flatMap((stop) => stop.blocks)).toEqual(lesson.blocks);
  });

  it('makes the expected stops', () => {
    expect(keys('courses/classical-ml/01')).toEqual(['1', '2', '3', '4', 'check', 'recap']);
    expect(keys('courses/neural-networks/07')).toEqual(['1']);
    expect(lessons.filter(({ id }) => keys(id).includes('check'))).toHaveLength(102);
    expect(lessons.filter(({ id }) => keys(id).includes('recap'))).toHaveLength(147);
  });

  it('gives every stop of a lesson its own address', () => {
    for (const { id } of lessons) expect(new Set(keys(id)).size).toBe(keys(id).length);
  });

  it('names stops after their part or section', () => {
    expect(stopsOf('courses/classical-ml/01').map(({ title }) => title)).toEqual([
      'Features and a label', 'A model is a function with numbers to fill in', 'Two kinds of answer',
      'New rows are the test', 'Check yourself', 'What to remember',
    ]);
    const recaps = lessons.flatMap(({ id }) => stopsOf(id).filter(({ key }) => key === 'recap').map(({ title }) => title));
    expect(new Set(recaps)).toEqual(new Set(['What to remember', 'Recap and going further']));
  });
});

describe('readStopAddress', () => {
  it.each([
    ['01', 'part=3', { slug: '01', key: '3' }],
    ['01', 'part=check', { slug: '01', key: 'check' }],
    ['01', 'part-2', { slug: '01', key: '2' }],
    ['01#part-2', '', { slug: '01', key: '2' }],
    ['01', '', { slug: '01', key: '' }],
    ['01', undefined, { slug: '01', key: '' }],
  ])('reads %s?%s', (param, query, expected) => {
    expect(readStopAddress(param, query)).toEqual(expected);
  });
});

describe('openingStop', () => {
  const stops = ['1', '2', '3', 'check'].map((key): Stop => ({ key, title: key, blocks: [] }));

  it('opens the asked stop, else the first unfinished one', () => {
    expect(openingStop(stops, '3', [], false).key).toBe('3');
    expect(openingStop(stops, '9', ['1'], false).key).toBe('2');
    expect(openingStop(stops, '', ['1', '2'], false).key).toBe('3');
    expect(openingStop(stops, '', [], true).key).toBe('1');
  });

  it('opens the last stop when every stop is done but the lesson is not finished', () => {
    expect(openingStop(stops, '', ['1', '2', '3', 'check'], false).key).toBe('check');
  });

  it('offers an optional stop first, but never brings anyone back to it', () => {
    const withExtra = [{ key: 'street', title: 'Street', blocks: [], optional: true }, ...stops];
    expect(openingStop(withExtra, '', [], false).key).toBe('street');
    expect(openingStop(withExtra, '', ['1'], false).key).toBe('2');
    expect(openingStop(withExtra, '', [], true).key).toBe('1');
    expect(openingStop(withExtra, 'street', ['1'], false).key).toBe('street');
  });
});
