// Pull the embedded archive-data JSON out of Study Library.html and keep the
// AI reading collection. Bodies are NOT taken from here (the embedded
// neural-networks/09 is the stale paywalled stub) — only structure/metadata.

export interface ArchiveGroup {
  id: string; // module outline id, e.g. "courses/statistics"
  name: string; // module name, e.g. "Statistics and Regression"
  items: string[]; // ordered lesson ids
}
export interface ArchiveCollection {
  id: string; // "ai"
  name: string;
  groups: ArchiveGroup[];
}
export interface ArchiveDoc {
  id: string;
  title: string;
  source?: string;
  collection: string;
  kind: string; // "outline" | "lesson" | ...
  preview?: boolean;
  module?: string;
  previous?: string;
  next?: string;
  body?: string;
}
export interface ArchiveMeta {
  collections: ArchiveCollection[];
  documents: ArchiveDoc[];
}

const READING_COLLECTIONS = new Set(['ai']);

export function extractArchiveMeta(html: string): ArchiveMeta {
  const m = html.match(
    /<script id="archive-data" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!m) throw new Error('archive-data script not found in Study Library.html');
  const data = JSON.parse(m[1]) as { collections: ArchiveCollection[]; documents: ArchiveDoc[] };

  return {
    collections: data.collections.filter((c) => READING_COLLECTIONS.has(c.id)),
    documents: data.documents.filter((d) => READING_COLLECTIONS.has(d.collection)),
  };
}
