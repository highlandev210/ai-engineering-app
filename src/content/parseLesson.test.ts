import { describe, it, expect } from 'vitest';
import { parseLesson } from './parseLesson';
import type { LessonMeta, PartBlock, SectionBlock, RememberBlock } from './schema';
import statistics03 from './__fixtures__/statistics-03.txt?raw';
import markets07 from './__fixtures__/markets-07.txt?raw';

const stats03Meta: LessonMeta = {
  id: 'courses/statistics/03',
  collectionId: 'ai',
  moduleSlug: 'statistics',
  number: '03',
  slug: '03',
};

describe('parseLesson header', () => {
  it('extracts title and standfirst from the header', () => {
    const lesson = parseLesson(statistics03, stats03Meta);
    expect(lesson.title).toBe('Tests and p-values');
    expect(lesson.standfirst).toMatch(/^How surprising your data would be if nothing were going on\./);
  });
});

describe('parseLesson structure', () => {
  it('splits "Part N. Title" into a part block with n, title and goal', () => {
    const lesson = parseLesson(statistics03, stats03Meta);
    const part1 = lesson.blocks.find(
      (b): b is PartBlock => b.type === 'part' && b.n === 1,
    );
    expect(part1).toBeDefined();
    expect(part1!.title).toBe('Assume nothing is going on');
    expect(part1!.goal).toMatch(/Compute a p-value/);
  });

  it('treats the lesson-wide headings as section blocks', () => {
    const lesson = parseLesson(statistics03, stats03Meta);
    const sections = lesson.blocks
      .filter((b): b is SectionBlock => b.type === 'section')
      .map((b) => b.title);
    expect(sections).toEqual(
      expect.arrayContaining(["Where you'll meet it", 'Check yourself', 'What to remember']),
    );
  });

  it('preserves unicode math symbols (√, ×) and the archive nbsp exactly', () => {
    const lesson = parseLesson(statistics03, stats03Meta);
    const joined = JSON.stringify(lesson.blocks);
    // The archive separates computation tokens with NO-BREAK SPACE (U+00A0).
    const nbsp = ' ';
    const expected = `√(100${nbsp}×${nbsp}0.5${nbsp}×${nbsp}0.5) =${nbsp}5`;
    expect(joined).toContain(expected);
  });

  it('never returns zero blocks, for any lesson', () => {
    expect(parseLesson(statistics03, stats03Meta).blocks.length).toBeGreaterThan(0);
    expect(
      parseLesson(markets07, { ...stats03Meta, id: 'courses/markets/07', moduleSlug: 'markets', number: '07', slug: '07' })
        .blocks.length,
    ).toBeGreaterThan(0);
  });

  it('parses "What to remember" into a structured remember block with parts and summaries', () => {
    const lesson = parseLesson(statistics03, stats03Meta);
    const rem = lesson.blocks.find((b): b is RememberBlock => b.type === 'remember');
    expect(rem).toBeDefined();
    expect(rem!.parts.length).toBe(4);
    expect(rem!.parts[0].part).toBe(1);
    expect(rem!.parts[0].title).toBe('Assume nothing is going on');
    expect(rem!.parts[0].summary).toContain('p-value assumes the null hypothesis');
    expect(rem!.parts[1].part).toBe(2);
    expect(rem!.parts[1].title).toBe('Counting in standard errors');
  });
});
