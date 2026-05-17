import { get } from 'svelte/store';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createProgress } from './progress';

const NEW_KEY = 'ai-engineering-app-v1';
const OLD_KEY = 'ai-engineering-study-library-v1';

beforeEach(() => localStorage.clear());

describe('progress store', () => {
  it('persists a completed lesson to localStorage', () => {
    const p = createProgress();
    p.markComplete('courses/statistics/03');
    expect(p.isComplete('courses/statistics/03')).toBe(true);
    const saved = JSON.parse(localStorage.getItem(NEW_KEY)!);
    expect(saved.completed).toContain('courses/statistics/03');
  });

  it('migrates completed + lastRead from the old study-library key', () => {
    localStorage.setItem(
      OLD_KEY,
      JSON.stringify({ completed: ['courses/classical-ml/01'], lastRead: 'courses/classical-ml/01' }),
    );
    const p = createProgress();
    expect(p.isComplete('courses/classical-ml/01')).toBe(true);
    expect(JSON.parse(localStorage.getItem(NEW_KEY)!).completed).toContain('courses/classical-ml/01');
  });

  it('ignores malformed stored JSON without throwing', () => {
    localStorage.setItem(NEW_KEY, '{ not json');
    const p = createProgress();
    expect(p.isComplete('anything')).toBe(false);
  });

  it('keeps progress saved before the redesign', () => {
    localStorage.setItem(NEW_KEY, JSON.stringify({ completed: ['a'], lastRead: 'a' }));
    const p = createProgress();
    expect(p.isComplete('a')).toBe(true);
    expect(get(p.lastRead)).toBe('a');
    expect([get(p.start), get(p.stops), get(p.view)]).toEqual(['', {}, 'stops']);
  });

  it('saves the start, stops and view', () => {
    const p = createProgress();
    p.setStart('tools');
    p.markStop('a', '1');
    p.markStop('a', '1');
    p.markStop('a', 'check');
    p.setView('page');
    const q = createProgress();
    expect([get(q.start), get(q.stops), get(q.view)]).toEqual(['tools', { a: ['1', 'check'] }, 'page']);
  });

  it('keeps what two open tabs each finish', () => {
    const one = createProgress();
    const two = createProgress();
    one.markComplete('a');
    two.markComplete('b');
    one.markStop('c', '1');
    expect(JSON.parse(localStorage.getItem(NEW_KEY)!)).toMatchObject({
      completed: ['a', 'b'],
      stops: { c: ['1'] },
    });
  });

  it('catches up when another tab saves', () => {
    const p = createProgress();
    localStorage.setItem(NEW_KEY, JSON.stringify({ completed: ['b'], lastRead: 'b', start: 'build' }));
    window.dispatchEvent(new StorageEvent('storage', { key: NEW_KEY }));
    expect(p.isComplete('b')).toBe(true);
    expect(get(p.start)).toBe('build');
  });

  it('ignores values it does not recognise', () => {
    localStorage.setItem(
      NEW_KEY,
      JSON.stringify({ completed: ['a', 4], start: 'moon', stops: { a: 'x', b: ['1', 2] }, view: 7 }),
    );
    const p = createProgress();
    expect([get(p.start), get(p.stops), get(p.view), p.isComplete('a')]).toEqual(['', { b: ['1'] }, 'stops', true]);
  });

  it('works for the visit when storage is blocked', () => {
    const blocked = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
    } as unknown as Storage;
    const p = createProgress(blocked);
    p.markComplete('a');
    p.markStop('b', '1');
    p.setStart('learn');
    expect(p.isComplete('a')).toBe(true);
    expect(get(p.stops)).toEqual({ b: ['1'] });
    expect(get(p.start)).toBe('learn');
  });

  it('keeps every change of the visit when storage is full', () => {
    localStorage.setItem(NEW_KEY, JSON.stringify({ completed: ['old'], lastRead: 'old' }));
    const full = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem() { throw new Error('quota'); },
    } as unknown as Storage;
    const p = createProgress(full);
    p.markComplete('a');
    p.markComplete('b');
    expect([...get(p.completed)]).toEqual(['old', 'a', 'b']);
  });

  it('starts empty when the browser refuses access to storage at all', () => {
    const spy = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('denied'); });
    try {
      const p = createProgress();
      p.markComplete('a');
      expect(p.isComplete('a')).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});
