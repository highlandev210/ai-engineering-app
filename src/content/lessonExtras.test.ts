import { describe, expect, it } from 'vitest';
import { loadLesson } from './index';
import { getLessonVisual } from './lessonExtras';
import { modelFor } from '../lib/figures/classicalML';

describe('Classical Machine Learning pilot', () => {
  it.each([
    ['01', 2],
    ['02', 3],
    ['03', 4],
  ] as const)('connects lesson %s’s figures to their drawings', async (number, count) => {
    const lesson = (await loadLesson(`courses/classical-ml/${number}`))!;
    const figures = lesson.blocks.filter((block) => block.type === 'figure');
    expect(figures).toHaveLength(count);
    expect(new Set(figures.map((figure) => getLessonVisual(lesson.id, figure))).size).toBe(count);
    expect(figures.every((figure) => getLessonVisual(lesson.id, figure))).toBe(true);
  });

  it('reproduces the lesson’s residuals and mean squared error', () => {
    const start = modelFor(25, 200);
    expect(start.rows.map(({ residual }) => residual)).toEqual([150, -50, 0, 0, -250]);
    expect(start.mse).toBe(17_500);
    expect(modelFor(20, 500).mse).toBe(5_000);
  });
});
