import { describe, it, expect } from 'vitest';
import { getCollections, getModule, loadLesson, search } from './index';
import type { RememberBlock } from './schema';

describe('content access layer', () => {
  it('exposes the AI reading collection', () => {
    const cols = getCollections();
    expect(cols.map((c) => c.id).sort()).toEqual(['ai']);
  });

  it('loadLesson returns a known lesson by id', async () => {
    expect((await loadLesson('courses/classical-ml/07'))?.title).toBe('Cross-validation and tuning');
    expect(await loadLesson('courses/does-not-exist/99')).toBeUndefined();
  });

  it('courses/classical-ml/01 contains structured What to remember block with part links', async () => {
    const lesson = await loadLesson('courses/classical-ml/01');
    expect(lesson).toBeDefined();
    const rem = lesson?.blocks.find((b): b is RememberBlock => b.type === 'remember');
    expect(rem).toBeDefined();
    expect(rem!.parts.length).toBe(4);
    expect(rem!.parts[1].part).toBe(2);
    expect(rem!.parts[1].title).toBe('A model is a function with numbers to fill in');
    expect(rem!.cheatSheet?.length).toBeGreaterThan(0);
    expect(rem!.tryThis?.title).toBe('Fit a first model, then read a real table');
    expect(rem!.glossary?.length).toBeGreaterThan(0);
    expect(rem!.watch?.length).toBeGreaterThan(0);
    expect(rem!.readNext?.length).toBeGreaterThan(0);
  });

  it('getModule lists its lessons in order', () => {
    const mod = getModule('ai', 'classical-ml');
    expect(mod?.title).toBe('Classical Machine Learning');
    expect(mod?.lessons[2].id).toBe('courses/classical-ml/03');
  });

  it('search finds a lesson by title, case-insensitively', async () => {
    const hits = await search('cross-validation');
    expect(hits.some((h) => h.id === 'courses/classical-ml/07')).toBe(true);
    const upper = await search('CROSS-VALIDATION');
    expect(upper.some((h) => h.id === 'courses/classical-ml/07')).toBe(true);
  });

  it('finds words that appear only in the lesson text', async () => {
    const hits = await search('kappa');
    expect(hits.some((h) => h.id.startsWith('courses/evals/'))).toBe(true);
  });

  it('does not match the names of data fields', async () => {
    expect(await search('imageDescription')).toHaveLength(0);
  });

  it('ranks title matches first', async () => {
    expect((await search('linear regression'))[0].id).toBe('courses/classical-ml/02');
  });

  it.each([
    ['sql join', 'courses/engineering-toolkit/08'],
    ['git merge conflict', 'courses/engineering-toolkit/04'],
    ['regression linear', 'courses/classical-ml/02'],
  ])('finds %s when the words are apart, best title first', async (query, id) => {
    expect((await search(query))[0]?.id).toBe(id);
  });

  it('needs every word', async () => {
    expect(await search('linear zzzzz')).toHaveLength(0);
  });

  it('treats curly and straight quotes alike', async () => {
    const straight = await search("don't");
    expect(straight.length).toBeGreaterThan(0);
    expect(await search('don’t')).toEqual(straight);
  });

  it('returns nothing for an empty query', async () => {
    expect(await search('   ')).toHaveLength(0);
  });
});
