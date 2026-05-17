import { derived, get, writable, type Readable } from 'svelte/store';
import { starts, type StartId } from './journey';

const NEW_KEY = 'ai-engineering-app-v1';
const OLD_KEY = 'ai-engineering-study-library-v1';

export type LessonView = 'stops' | 'page';

interface Saved {
  completed: string[];
  lastRead: string;
  start: StartId | '';
  /** The stops finished in each lesson, by lesson id. */
  stops: Record<string, string[]>;
  view: LessonView;
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [];

function coerce(value: unknown): Saved {
  const v = (value ?? {}) as Partial<Record<keyof Saved, unknown>>;
  const stops = v.stops && typeof v.stops === 'object' ? Object.entries(v.stops) : [];
  return {
    completed: strings(v.completed),
    lastRead: typeof v.lastRead === 'string' ? v.lastRead : '',
    start: starts.find(({ id }) => id === v.start)?.id ?? '',
    stops: Object.fromEntries(stops.filter(([, keys]) => Array.isArray(keys)).map(([id, keys]) => [id, strings(keys)])),
    view: v.view === 'page' ? 'page' : 'stops',
  };
}

function read(storage: Storage | undefined, key: string): Saved | undefined {
  try {
    const raw = storage?.getItem(key);
    return raw ? coerce(JSON.parse(raw)) : undefined;
  } catch {
    return undefined; // blocked, or not JSON
  }
}

function write(storage: Storage | undefined, saved: Saved): boolean {
  try {
    storage?.setItem(NEW_KEY, JSON.stringify(saved));
    return !!storage;
  } catch {
    return false; // blocked or full
  }
}

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

const added = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);

export interface Progress {
  completed: Readable<Set<string>>;
  lastRead: Readable<string>;
  start: Readable<StartId | ''>;
  stops: Readable<Record<string, string[]>>;
  view: Readable<LessonView>;
  markComplete: (id: string) => void;
  isComplete: (id: string) => boolean;
  setLastRead: (id: string) => void;
  setStart: (id: StartId) => void;
  markStop: (lessonId: string, key: string) => void;
  setView: (view: LessonView) => void;
}

export function createProgress(storage: Storage | undefined = browserStorage()): Progress {
  const state = writable<Saved>(read(storage, NEW_KEY) ?? read(storage, OLD_KEY) ?? coerce(null));
  let inStorage = write(storage, get(state));

  // Start from what's in storage, so a second open tab doesn't undo this one's progress.
  // Once a save has failed, storage is out of date and memory is the better record.
  function change(edit: (saved: Saved) => Partial<Saved>): void {
    const saved = (inStorage && read(storage, NEW_KEY)) || get(state);
    const next = { ...saved, ...edit(saved) };
    inStorage = write(storage, next);
    state.set(next);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', ({ key }) => {
      const saved = key === NEW_KEY ? read(storage, NEW_KEY) : undefined;
      if (saved) state.set(saved);
    });
  }

  return {
    completed: derived(state, ({ completed }) => new Set(completed)),
    lastRead: derived(state, ({ lastRead }) => lastRead),
    start: derived(state, ({ start }) => start),
    stops: derived(state, ({ stops }) => stops),
    view: derived(state, ({ view }) => view),
    markComplete: (id) => change(({ completed }) => ({ completed: added(completed, id) })),
    isComplete: (id) => get(state).completed.includes(id),
    setLastRead: (id) => change(() => ({ lastRead: id })),
    setStart: (id) => change(() => ({ start: id })),
    markStop: (lessonId, key) =>
      change(({ stops }) => ({ stops: { ...stops, [lessonId]: added(stops[lessonId] ?? [], key) } })),
    setView: (view) => change(() => ({ view })),
  };
}

export const progress = createProgress();
