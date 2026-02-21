import { describe, it, expect } from 'vitest';
import { parseLesson } from './parseLesson';
import type { LessonMeta, ExampleBlock, DefinitionBlock, FigureBlock, ProseBlock } from './schema';
import statistics03 from './__fixtures__/statistics-03.txt?raw';

const meta: LessonMeta = {
  id: 'courses/statistics/03',
  collectionId: 'ai',
  moduleSlug: 'statistics',
  number: '03',
  slug: '03',
};

const lesson = parseLesson(statistics03, meta);

describe('parseLesson examples', () => {
  it('parses an Example into label, title, step rows and answer', () => {
    const ex = lesson.blocks.find(
      (b): b is ExampleBlock => b.type === 'example' && b.label === 'Example 2.1',
    );
    expect(ex).toBeDefined();
    expect(ex!.title).toBe('60 heads in 100 flips');
    expect(ex!.setup).toMatch(/^A coin lands heads 60 times/);
    expect(ex!.steps).toHaveLength(4);

    const text = (i: number) => ex!.steps[i].text.replace(/ /g, ' ');
    expect(text(0)).toContain('What a fair coin expects');
    expect(text(0)).toContain('50 heads');
    expect(text(2)).toContain('Measure the distance');
    expect(text(2)).toContain('= 2.0');
    expect(text(3)).toContain('Read the bell curve');

    expect(ex!.answer!.replace(/ /g, ' ')).toMatch(/z = 2\.0, and p ≈ 0\.046/);
  });
});

describe('parseLesson definitions', () => {
  it('parses a definition callout with its formula', () => {
    const def = lesson.blocks.find(
      (b): b is DefinitionBlock => b.type === 'definition' && b.term === 'Z-score',
    );
    expect(def).toBeDefined();
    expect(def!.body).toMatch(/standard errors/);
    expect(def!.formula).toBeDefined();
    expect(def!.formula!).toContain('result');
    expect(def!.formula!).toContain('expected');
  });

  it('does not mistake "What to remember" recap titles for definitions', () => {
    const terms = lesson.blocks
      .filter((b): b is DefinitionBlock => b.type === 'definition')
      .map((b) => b.term);
    expect(terms).toContain('Z-score'); // a real definition is still found
    expect(terms).not.toContain('Assume nothing is going on'); // a recap/part title, not a definition
  });
});

describe('parseLesson figures', () => {
  it('parses an Image description + Figure caption into one figure block', () => {
    const fig = lesson.blocks.find(
      (b): b is FigureBlock => b.type === 'figure' && b.figureLabel === 'Figure 1',
    );
    expect(fig).toBeDefined();
    expect(fig!.imageDescription).toMatch(/sequences/);
    expect(fig!.caption).toMatch(/p-value/);
  });
});

describe('parseLesson fallback', () => {
  it('turns an unrecognized line into prose, never dropping it', () => {
    const raw = [
      '01 · Demo',
      'Source: https://example.test/x',
      '',
      'Demo',
      '',
      'An intro paragraph.',
      '',
      'ZZZ_UNCLASSIFIABLE_SENTINEL a line with no known shape.',
    ].join('\n');
    const l = parseLesson(raw, { ...meta, id: 'x', title: 'Demo' });
    const joined = l.blocks
      .filter((b): b is ProseBlock => b.type === 'prose')
      .map((b) => b.text)
      .join('\n');
    expect(joined).toContain('ZZZ_UNCLASSIFIABLE_SENTINEL');
  });
});

describe('parseLesson worked examples with an answer', () => {
  const parse = (...lines: string[]) =>
    parseLesson(['01 · T', 'T', 'Intro.', 'Part 1. P', 'Goal.', 'Example 1.1', 'Title', ...lines].join('\n\n'), meta).blocks.slice(1);

  it('keeps every line between the question and the answer as a step', () => {
    expect(parse(
      'Where is the shell after each cd?',
      'Start at home pwd → /home/ana A new terminal starts in your home folder.',
      'Add up 2 + 2 = 4 Easy.',
      'Go home cd → /home/ana',
      'Answer In /home/ana.',
      'Then the lesson goes on.',
    )).toEqual([
      {
        type: 'example', label: 'Example 1.1', title: 'Title', setup: 'Where is the shell after each cd?',
        steps: [
          { text: 'Start at home pwd → /home/ana A new terminal starts in your home folder.' },
          { text: 'Add up 2 + 2 = 4 Easy.' },
          { text: 'Go home cd → /home/ana' },
        ],
        answer: 'In /home/ana.',
      },
      { type: 'prose', text: 'Then the lesson goes on.' },
    ]);
  });

  it('joins a note that the archive broke off its step', () => {
    const [example] = parse(
      'Make a backup.',
      'Make the folders mkdir -p backup/2026-11',
      '-p makes backup first.',
      'Rename mv backup archive',
      'mv to a new name is a rename.',
      'Answer Done.',
    );
    expect(example).toMatchObject({
      steps: [
        { text: 'Make the folders mkdir -p backup/2026-11 -p makes backup first.' },
        { text: 'Rename mv backup archive mv to a new name is a rename.' },
      ],
    });
  });

  it('does not reach into the next block for an answer', () => {
    const blocks = parse('A table row = 1', 'Commentary.', 'Your turn', 'Which?', 'A one', 'B two', 'C three', 'D four', 'Answer me this.');
    expect(blocks.map(({ type }) => type)).toEqual(['example', 'prose', 'question', 'prose']);
    expect(blocks[0]).not.toHaveProperty('answer');
  });
});
