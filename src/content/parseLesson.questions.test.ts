import { describe, it, expect } from 'vitest';
import { parseLesson } from './parseLesson';
import type { LessonMeta, QuestionBlock, CodeBlock } from './schema';
import statistics03 from './__fixtures__/statistics-03.txt?raw';

const meta: LessonMeta = {
  id: 'courses/statistics/03',
  collectionId: 'ai',
  moduleSlug: 'statistics',
  number: '03',
  slug: '03',
};
const lesson = parseLesson(statistics03, meta);

describe('parseLesson questions', () => {
  it('parses a "Your turn" prompt + A–D into a question block', () => {
    const q = lesson.blocks.find(
      (b): b is QuestionBlock => b.type === 'question' && b.kind === 'your-turn',
    );
    expect(q).toBeDefined();
    expect(q!.options).toHaveLength(4);
    expect(q!.prompt.length).toBeGreaterThan(0);
  });

  it('parses the numbered "Check yourself" questions', () => {
    const checks = lesson.blocks.filter(
      (b): b is QuestionBlock => b.type === 'question' && b.kind === 'check',
    );
    expect(checks).toHaveLength(4);
    for (const c of checks) expect(c.options).toHaveLength(4);
  });
});

describe('parseLesson "Guess first"', () => {
  it('parses "Guess first" + A–D into a question block', () => {
    const raw = ['01 · T', 'T', 'Intro.', 'Part 1. P', 'Goal.', 'Guess first', 'What happens?',
      'A one', 'B two', 'C three', 'D four', 'Then it goes on.'].join('\n');
    const { blocks } = parseLesson(raw, meta);
    expect(blocks[1]).toEqual({
      type: 'question', kind: 'guess-first', prompt: 'What happens?', options: ['one', 'two', 'three', 'four'],
    });
    expect(blocks[2]).toEqual({ type: 'prose', text: 'Then it goes on.' });
  });
});

describe('parseLesson code', () => {
  it('captures a multi-line code block as one block, without leaking into prose', () => {
    const codeBlocks = lesson.blocks.filter((b): b is CodeBlock => b.type === 'code');
    const pyBlock = codeBlocks.find((b) => b.text.includes('def p_exact'));
    expect(pyBlock).toBeDefined();
    expect(pyBlock!.text).toContain('def p_normal');

    // no code leaked into other block types
    const nonCode = lesson.blocks
      .filter((b) => b.type !== 'code')
      .map((b) => JSON.stringify(b))
      .join('\n');
    expect(nonCode).not.toContain('def p_exact');
  });
});
