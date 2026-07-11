import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { Lesson } from '../../content/schema';
import { buildStops } from '../stops';
import BlockRenderer from './BlockRenderer.svelte';

const files = import.meta.glob<Lesson>('../../content/generated/lessons/*.json', { eager: true, import: 'default' });
const lessons = Object.values(files);

afterEach(cleanup);

describe('every lesson', () => {
  it('finds them all', () => expect(lessons).toHaveLength(176));

  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))('%s can be drawn', (id, lesson) => {
    const stops = buildStops(lesson);
    expect(new Set(stops.map(({ key }) => key)).size).toBe(stops.length);
    for (const block of stops.flatMap(({ blocks }) => blocks)) {
      const { container } = render(BlockRenderer, { block, lessonId: id, open: true });
      expect(container.textContent?.trim() || container.querySelector('svg, img')).toBeTruthy();
    }
  });
});
