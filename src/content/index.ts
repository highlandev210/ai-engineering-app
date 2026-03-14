import type { Collection, Module, Lesson, ContentIndex } from './schema';
import { normalize } from './normalize';
import indexData from './generated/index.json';

const index = indexData as unknown as ContentIndex;

// Lesson text loads when a lesson is opened, so the first visit stays light.
const lessonFiles = import.meta.glob<Lesson>('./generated/lessons/*.json', { import: 'default' });

export function getCollections(): Collection[] {
  return index.collections;
}

export function getCollection(id: string): Collection | undefined {
  return index.collections.find((c) => c.id === id);
}

export function getModule(collectionId: string, moduleSlug: string): Module | undefined {
  return getCollection(collectionId)?.modules.find((m) => m.slug === moduleSlug);
}

export async function loadLesson(id: string): Promise<Lesson | undefined> {
  return lessonFiles[`./generated/lessons/${id.replaceAll('/', '__')}.json`]?.();
}

// --- search ---

export interface SearchHit {
  id: string;
  title: string;
  moduleTitle: string;
  collectionId: string;
}

/** Lessons that mention every word, best first: in the title, then as typed, then anywhere. */
export async function search(query: string): Promise<SearchHit[]> {
  const q = normalize(query).trim().replace(/\s+/g, ' ');
  if (q === '') return [];
  const words = q.split(' ');
  const { default: records } = await import('./generated/search.json');
  const text = new Map(records.map(({ id, hay }) => [id, hay]));

  const found: { hit: SearchHit; score: number }[] = [];
  for (const collection of index.collections) {
    for (const mod of collection.modules) {
      for (const { id, title } of mod.lessons) {
        const name = normalize(`${title} ${mod.title}`);
        const hay = text.get(id) ?? '';
        if (!words.every((word) => name.includes(word) || hay.includes(word))) continue;
        const inTitle = words.filter((word) => name.includes(word)).length / words.length;
        const score = name.includes(q) ? 3 : inTitle === 1 ? 2 : inTitle + (hay.includes(q) ? 1 : 0);
        found.push({ hit: { id, title, moduleTitle: mod.title, collectionId: collection.id }, score });
      }
    }
  }
  return found.sort((a, b) => b.score - a.score).map(({ hit }) => hit);
}
