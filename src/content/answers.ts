import type { LessonVisual } from './lessonExtras';
import type { QuestionBlock } from './schema';

export interface ReviewedQuestion {
  id: string;
  prompt: string;
  correctOption: string;
  explanation: string;
  /** What to think about after each wrong option, without giving the answer. */
  hints: Record<string, string>;
  visual?: LessonVisual;
}

// One file per module, holding its answers by lesson id.
const files = import.meta.glob<Record<string, ReviewedQuestion[]>>(
  ['./answers/*.json', '!./answers/unsettled.json'],
  { eager: true, import: 'default' },
);
export const answers: Record<string, ReviewedQuestion[]> = Object.assign({}, ...Object.values(files));

const plain = (text: string) => text.replaceAll(' ', ' ');

export function getReviewedQuestion(lessonId: string, block: QuestionBlock): ReviewedQuestion | undefined {
  const review = answers[lessonId]?.find(({ prompt }) => prompt === plain(block.prompt));
  return review && block.options.some((option) => isCorrectAnswer(review, option)) ? review : undefined;
}

export function isCorrectAnswer(review: ReviewedQuestion, option: string): boolean {
  return plain(option) === review.correctOption;
}

export function hintFor(review: ReviewedQuestion, option: string): string | undefined {
  return review.hints[plain(option)];
}

/** Names a saved choice for a question that has no checked answer, and so no id. */
export function questionKey(block: QuestionBlock): string {
  return plain(block.prompt).toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 80);
}
