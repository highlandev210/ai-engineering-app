import { describe, expect, it } from 'vitest';
import { answers, getReviewedQuestion, isCorrectAnswer, questionKey } from './answers';
import unsettled from './answers/unsettled.json';
import { loadLesson } from './index';
import type { QuestionBlock } from './schema';

const plain = (text: string) => text.replaceAll(' ', ' ');
const questionsIn = async (id: string) =>
  (await loadLesson(id))!.blocks.filter((block): block is QuestionBlock => block.type === 'question');

/** Lessons where every question must be answered, or listed as unsettled. */
const numbered = (module: string, count: number) =>
  Array.from({ length: count }, (_, i) => `courses/${module}/${String(i + 1).padStart(2, '0')}`);
const covered = [...numbered('classical-ml', 13), ...numbered('engineering-toolkit', 12)];
const reviewed = Object.entries(answers);

describe('checked answers', () => {
  it.each(covered)('%s: every question is answered or listed as unsettled', async (id) => {
    const missing = (await questionsIn(id)).filter(
      (question) =>
        !getReviewedQuestion(id, question) &&
        !unsettled.some((entry: { lessonId: string; prompt: string }) => entry.lessonId === id && entry.prompt === plain(question.prompt)),
    );
    expect(missing.map(({ prompt }) => prompt)).toEqual([]);
  });

  it('keeps unsettled questions unmarked', async () => {
    for (const entry of unsettled as { lessonId: string; prompt: string; why: string }[]) {
      const question = (await questionsIn(entry.lessonId)).find(({ prompt }) => plain(prompt) === entry.prompt);
      expect(question, entry.prompt).toBeDefined();
      expect(getReviewedQuestion(entry.lessonId, question!), entry.prompt).toBeUndefined();
      expect(entry.why.length).toBeGreaterThan(20);
    }
  });

  it.each(reviewed)('%s: every answer fits its lesson', async (id, reviews) => {
    const questions = await questionsIn(id);
    for (const review of reviews) {
      const matching = questions.filter(({ prompt }) => plain(prompt) === review.prompt);
      expect(matching, review.prompt).toHaveLength(1);
      const options = matching[0].options.map(plain);
      expect(options.filter((option) => option === review.correctOption), review.id).toHaveLength(1);
      expect(Object.keys(review.hints).sort(), review.id).toEqual(options.filter((option) => option !== review.correctOption).sort());
      expect(review.explanation.length, review.id).toBeGreaterThan(20);
    }
    expect(new Set(reviews.map((review) => review.id)).size).toBe(reviews.length);
  });

  it.each(reviewed)('%s: no hint gives the answer away', (_, reviews) => {
    for (const { id, correctOption, hints } of reviews) {
      for (const hint of Object.values(hints)) {
        expect(hint.length, id).toBeGreaterThan(15);
        expect(hint.includes(correctOption), `${id}: ${hint}`).toBe(false);
        // With one option left that fits, these hand over the answer.
        expect(hint, id).not.toMatch(/other way round|swapped|wrong order|size is right/i);
      }
    }
  });
});

describe('matching a question to its answer', () => {
  const id = 'courses/classical-ml/01';

  it('ignores option order and non-breaking spaces', async () => {
    const [question] = await questionsIn(id);
    const review = getReviewedQuestion(id, {
      ...question, prompt: question.prompt.replaceAll(' ', ' '), options: question.options.toReversed(),
    })!;
    expect(review.id).toBe('listing-day');
    expect(question.options.filter((option) => isCorrectAnswer(review, option))).toHaveLength(1);
  });

  it('leaves a question unmarked when its answer is no longer an option', async () => {
    const [question] = await questionsIn(id);
    expect(getReviewedQuestion(id, { ...question, options: ['something', 'else'] })).toBeUndefined();
  });

  it('makes a short, stable key for a question without an answer', () => {
    const block: QuestionBlock = { type: 'question', kind: 'check', prompt: `What is  it? ${'x'.repeat(200)}`, options: [] };
    expect(questionKey(block)).toHaveLength(80);
    expect(questionKey(block)).toMatch(/^what is it\? x/);
  });

  it('keeps those keys apart within every lesson', async () => {
    for (const lessonId of [...covered, 'courses/evals/01', 'courses/prompting/01']) {
      const keys = (await questionsIn(lessonId)).map(questionKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
