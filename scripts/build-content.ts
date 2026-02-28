import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalize } from '../src/content/normalize';
import { parseLesson } from '../src/content/parseLesson';
import type { Lesson, LessonRef, Module, Collection, ContentIndex } from '../src/content/schema';
import type { ArchiveMeta, ArchiveDoc } from './extract-archive-meta';
import { extractArchiveMeta } from './extract-archive-meta';

export interface BuildResult {
  index: ContentIndex;
  lessons: Record<string, Lesson>;
  warnings: string[];
}

const cleanTitle = (t: string): string => {
  const i = t.indexOf('·');
  return (i >= 0 ? t.slice(i + 1) : t).trim();
};

const NOT_TEXT = new Set(['type', 'kind', 'url', 'lang']);

/** Every piece of readable text in a lesson's blocks. */
function textOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(textOf);
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, v]) => (NOT_TEXT.has(key) ? [] : textOf(v)));
  }
  return [];
}

/** The last "You need …" sentence onwards of a lesson's introduction. */
export function needsFrom(standfirst?: string): string | undefined {
  const start = standfirst?.lastIndexOf('You need') ?? -1;
  return start >= 0 ? standfirst!.slice(start).trim() : undefined;
}

/**
 * Pure build: join archive metadata to lesson bodies (via readBody) and parse.
 * readBody returns the raw `.txt` body for an id, or null when it is missing.
 */
export function buildContent(
  meta: ArchiveMeta,
  readBody: (id: string) => string | null,
): BuildResult {
  const docById = new Map<string, ArchiveDoc>(meta.documents.map((d) => [d.id, d]));
  const lessons: Record<string, Lesson> = {};
  const warnings: string[] = [];
  const collections: Collection[] = [];

  for (const coll of meta.collections) {
    const modules: Module[] = [];
    for (const group of coll.groups) {
      const outline = docById.get(group.id);
      const summary = outline?.body ? outline.body.split('\n')[0].trim() : '';
      const moduleSlug = group.id.split('/').pop() ?? group.id;
      const lessonRefs: LessonRef[] = [];

      for (const lessonId of group.items) {
        const doc = docById.get(lessonId);
        const body = readBody(lessonId);
        if (!doc || body == null) {
          warnings.push(`skipped ${lessonId}: ${!doc ? 'no metadata' : 'no .txt body'}`);
          continue;
        }
        const number = lessonId.split('/').pop() ?? lessonId;
        const lesson = parseLesson(body, {
          id: lessonId,
          collectionId: coll.id,
          moduleSlug,
          number,
          slug: number,
          title: doc.title,
          preview: doc.preview,
        });
        if (doc.next) {
          const nd = docById.get(doc.next);
          lesson.next = { id: doc.next, title: nd ? cleanTitle(nd.title) : '' };
        }
        lessons[lessonId] = lesson;
        lessonRefs.push({
          id: lessonId,
          slug: number,
          number,
          title: cleanTitle(doc.title),
          preview: !!doc.preview,
          parts: lesson.blocks.filter((b) => b.type === 'part').length,
          needs: needsFrom(lesson.standfirst),
        });
      }

      modules.push({ id: group.id, slug: moduleSlug, title: group.name, summary, lessons: lessonRefs });
    }
    collections.push({ id: coll.id, name: coll.name, modules });
  }

  return { index: { collections }, lessons, warnings };
}

// --- CLI entry: read the archive from disk and write generated JSON ---

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const appRoot = join(here, '..');
  const archiveDir = process.env.ARCHIVE_DIR ?? join(appRoot, '..', 'Course Content');
  const html = readFileSync(join(archiveDir, 'Study Library.html'), 'utf8');
  const meta = extractArchiveMeta(html);
  const readBody = (id: string): string | null => {
    const p = join(archiveDir, `${id}.txt`);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  };

  const { index, lessons, warnings } = buildContent(meta, readBody);

  const outDir = join(appRoot, 'src', 'content', 'generated');
  const lessonsDir = join(outDir, 'lessons');
  rmSync(lessonsDir, { recursive: true, force: true });
  mkdirSync(lessonsDir, { recursive: true });
  writeFileSync(join(outDir, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
  for (const [id, lesson] of Object.entries(lessons)) {
    const flat = id.replace(/\//g, '__');
    writeFileSync(join(lessonsDir, `${flat}.json`), `${JSON.stringify(lesson)}\n`);
  }

  const records = Object.values(lessons).map(({ id, standfirst, blocks }) => ({
    id,
    hay: normalize([standfirst ?? '', ...textOf(blocks)].join(' ')),
  }));
  writeFileSync(join(outDir, 'search.json'), `${JSON.stringify(records)}\n`);

  const count = Object.keys(lessons).length;
  for (const w of warnings) console.warn(`warning: ${w}`);
  console.log(`built ${index.collections.length} collections, ` +
    `${index.collections.reduce((n, c) => n + c.modules.length, 0)} modules, ${count} lessons`);
  if (count !== 176) {
    console.error(`expected 176 lessons, got ${count}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
