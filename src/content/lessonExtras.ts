import type { FigureBlock } from './schema';

export type LessonVisual =
  | 'rent-table'
  | 'fit-comparison'
  | 'regression'
  | 'gradient-descent'
  | 'mean-point'
  | 'polynomial-fits'
  | 'data-split'
  | 'bias-variance'
  | 'customer-splits';

const figures: Record<string, Record<string, LessonVisual>> = {
  'courses/classical-ml/01': {
    'Figure 1': 'rent-table',
    'Figure 2': 'fit-comparison',
  },
  'courses/classical-ml/02': {
    'Figure 1': 'regression',
    'Figure 2': 'gradient-descent',
    'Figure 3': 'mean-point',
  },
  'courses/classical-ml/03': {
    'Figure 1': 'polynomial-fits',
    'Figure 2': 'data-split',
    'Figure 3': 'bias-variance',
    'Figure 4': 'customer-splits',
  },
};

export function getLessonVisual(lessonId: string, block: FigureBlock): LessonVisual | undefined {
  return block.figureLabel ? figures[lessonId]?.[block.figureLabel] : undefined;
}
