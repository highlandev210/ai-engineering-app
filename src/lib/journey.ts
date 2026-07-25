import { getCollections } from '../content';
import type { LessonRef, Module } from '../content/schema';

export type StartId = 'tools' | 'learn' | 'build';
export type LineId = 'green' | 'red' | 'blue';

export interface Start {
  id: StartId;
  line: LineId;
  label: string;
  intro: string;
}

export interface Entry {
  module: Module;
  lesson: LessonRef;
}

export type NextStep =
  | { kind: 'lesson'; entry: Entry }
  | { kind: 'python' }
  | { kind: 'map'; finished: boolean };

export const starts: readonly Start[] = [
  {
    id: 'tools',
    line: 'green',
    label: "I've never used a terminal",
    intro: 'You need a computer and nothing else. Learn to find your way around, look inside files and move them safely.',
  },
  {
    id: 'learn',
    line: 'red',
    label: 'I know a little Python',
    intro: 'You need a little Python and school algebra. Predict the rent of a flat from a small table of examples.',
  },
  {
    id: 'build',
    line: 'blue',
    label: 'I want to build with chat models',
    intro: 'You need a little Python. See what a chat model actually reads, then go straight to Prompting.',
  },
];

/** The modules on each line of the map, in order. */
export const lines: Record<LineId, readonly string[]> = {
  green: ['engineering-toolkit', 'classical-ml'],
  red: [
    'classical-ml', 'neural-networks', 'tokens-embeddings', 'transformers',
    'training-tuning', 'inference-serving', 'prompting',
  ],
  blue: ['tokens-embeddings', 'prompting', 'evals', 'search-retrieval', 'ai-agents', 'production-ai'],
};

/** The one line a module is drawn on when it's shown by itself. */
export function moduleLine(slug: string): LineId {
  return (['red', 'blue'] as const).find((line) => lines[line].includes(slug)) ?? 'green';
}

const routeLines: Record<StartId, readonly string[]> = {
  tools: [...new Set([...lines.green, ...lines.red, ...lines.blue])],
  learn: [...new Set([...lines.red, ...lines.blue])],
  build: lines.blue,
};

// Where a route takes only part of a module. Toolkit 7 onwards needs Python, and
// Prompting needs only the first Tokens and Embeddings lesson.
const partial: Partial<Record<StartId, Record<string, number>>> = {
  tools: { 'engineering-toolkit': 6 },
  build: { 'tokens-embeddings': 1 },
};

const modules = getCollections().flatMap((collection) => collection.modules);
const entries: Entry[] = modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));

/** The archive only has Part 1 of these lessons. */
export function isShort(lesson: LessonRef): boolean {
  return lesson.parts === 1;
}

function fullLessons(module: Module): LessonRef[] {
  return module.lessons.filter((lesson) => !isShort(lesson));
}

const routes = Object.fromEntries(
  starts.map(({ id }) => [
    id,
    routeLines[id].flatMap((slug) => {
      const module = modules.find((m) => m.slug === slug)!;
      return fullLessons(module).slice(0, partial[id]?.[slug]).map((lesson) => ({ module, lesson }));
    }),
  ]),
) as Record<StartId, Entry[]>;

export function findEntry(lessonId: string): Entry | undefined {
  return entries.find(({ lesson }) => lesson.id === lessonId);
}

export function route(start: StartId): Entry[] {
  return routes[start];
}

export function routeModules(start: StartId): string[] {
  return [...routeLines[start]];
}

function nextInModule(lessonId: string): Entry | undefined {
  const here = findEntry(lessonId);
  if (!here) return undefined;
  const later = here.module.lessons.slice(here.module.lessons.indexOf(here.lesson) + 1);
  const lesson = later.find((l) => !isShort(l));
  return lesson && { module: here.module, lesson };
}

/** What comes after finishing a lesson. */
export function nextStep(start: StartId, lessonId: string): NextStep {
  const index = route(start).findIndex(({ lesson }) => lesson.id === lessonId);
  if (index < 0) {
    const entry = nextInModule(lessonId);
    return entry ? { kind: 'lesson', entry } : { kind: 'map', finished: false };
  }
  const here = route(start)[index];
  const next = route(start)[index + 1];
  if (!next) return { kind: 'map', finished: true };
  if (here.module.slug === 'engineering-toolkit' && next.module !== here.module) return { kind: 'python' };
  return { kind: 'lesson', entry: next };
}

/** The lesson to continue with, or undefined once the whole route is done. */
export function currentEntry(
  start: StartId,
  lastRead: string,
  completed: ReadonlySet<string>,
): Entry | undefined {
  const last = findEntry(lastRead);
  if (last && !isShort(last.lesson) && !completed.has(last.lesson.id)) return last;

  const unfinished = route(start).filter(({ lesson }) => !completed.has(lesson.id));
  const order = routeModules(start);
  const isAfterLast = ({ module, lesson }: Entry) =>
    module === last?.module
      ? module.lessons.indexOf(lesson) > module.lessons.indexOf(last.lesson)
      : !!last && order.includes(last.module.slug) && order.indexOf(module.slug) > order.indexOf(last.module.slug);
  return unfinished.find(isAfterLast) ?? unfinished[0];
}

export function moduleCount(
  start: StartId,
  moduleSlug: string,
  completed: ReadonlySet<string>,
): { done: number; total: number } {
  const onRoute = route(start).filter(({ module }) => module.slug === moduleSlug).map(({ lesson }) => lesson);
  const module = modules.find(({ slug }) => slug === moduleSlug);
  const lessons = onRoute.length ? onRoute : module ? fullLessons(module) : [];
  return { done: lessons.filter(({ id }) => completed.has(id)).length, total: lessons.length };
}

/** How far someone is through a lesson, from the stops they've finished. */
export function reachedLabel(lesson: LessonRef, done: readonly string[]): string {
  for (let part = 1; part <= lesson.parts; part += 1) {
    if (!done.includes(String(part))) return `Part ${part} of ${lesson.parts}`;
  }
  return `All ${lesson.parts} parts done`;
}
