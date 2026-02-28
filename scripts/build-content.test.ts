import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { extractArchiveMeta } from './extract-archive-meta';
import { buildContent } from './build-content';

const ARCHIVE = process.env.ARCHIVE_DIR ?? join(__dirname, '..', '..', 'Course Content');
let hasArchive = false;
let archiveHtml = '';
try {
  archiveHtml = readFileSync(join(ARCHIVE, 'Study Library.html'), 'utf8');
  hasArchive = true;
} catch {
  hasArchive = false;
}

describe.skipIf(!hasArchive)('build-content', () => {
  const html = archiveHtml;
  const meta = hasArchive ? extractArchiveMeta(html) : { collections: [], documents: [] };
  const readBody = (id: string): string | null => {
    const p = join(ARCHIVE, `${id}.txt`);
    return existsSync(p) ? readFileSync(p, 'utf8') : null;
  };

  const built = hasArchive ? buildContent(meta, readBody) : { index: { collections: [] }, lessons: {}, warnings: [] };

  it('builds 1 collection, 12 modules and 176 lessons', () => {
    expect(built.index.collections).toHaveLength(1);
    expect(built.index.collections.flatMap((c) => c.modules)).toHaveLength(12);
    expect(Object.keys(built.lessons)).toHaveLength(176);
  });

  it('neural-networks/09 is complete, not the paywalled stub', () => {
    const l = built.lessons['courses/neural-networks/09'];
    expect(l).toBeDefined();
    expect(l.blocks.filter((b) => b.type === 'part').length).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(l.blocks)).not.toContain('Keep going with Pro');
  });

  it('every lesson has at least one block', () => {
    for (const id of Object.keys(built.lessons)) {
      expect(built.lessons[id].blocks.length).toBeGreaterThan(0);
    }
  });

  const blocks = Object.values(built.lessons).flatMap((l) => l.blocks);
  const refs = built.index.collections.flatMap((c) => c.modules.flatMap((m) => m.lessons));

  it('has 982 questions, three of them "Guess first"', () => {
    const questions = blocks.filter((b) => b.type === 'question');
    expect(questions).toHaveLength(982);
    expect(questions.filter((q) => q.kind === 'guess-first')).toHaveLength(3);
  });

  it('drops the source site’s footer links', () => {
    expect(blocks.filter((b) => JSON.stringify(b).includes('Spotted a mistake?'))).toHaveLength(0);
  });

  it('records part counts and what each lesson needs', () => {
    expect(refs.filter((r) => r.parts === 1)).toHaveLength(29);
    expect(refs.filter((r) => r.needs)).toHaveLength(117);
    expect(refs.find((r) => r.id === 'courses/engineering-toolkit/01')!.needs).toBe(
      'You need a computer and nothing else.',
    );
  });

  it('skips and logs a metadata id with no body, emitting no record', () => {
    const ghostMeta = structuredClone(meta);
    ghostMeta.collections[0].groups[0].items.push('courses/ghost/99');
    const rb = (id: string) => (id === 'courses/ghost/99' ? null : readBody(id));
    const { lessons, warnings } = buildContent(ghostMeta, rb);
    expect(lessons['courses/ghost/99']).toBeUndefined();
    expect(warnings.some((w) => w.includes('courses/ghost/99'))).toBe(true);
  });
});
