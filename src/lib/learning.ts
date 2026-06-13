export function moduleHref(track: { id: string }, module: { slug: string }) {
  return `#/${track.id}/${module.slug}`;
}

export function lessonHref(track: { id: string }, module: { slug: string }, lesson: { slug: string }) {
  return `${moduleHref(track, module)}/${lesson.slug}`;
}
