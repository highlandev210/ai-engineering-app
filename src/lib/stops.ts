import type { Block, Lesson } from '../content/schema';

export interface Stop {
  /** '1' to '5' for parts, then 'check' and 'recap'. */
  key: string;
  title: string;
  blocks: Block[];
  /** A warm-up people can skip. Nobody is brought back to it. */
  optional?: boolean;
}

function stopStartingAt(block: Block): Omit<Stop, 'blocks'> | undefined {
  if (block.type === 'part') return { key: String(block.n), title: block.title };
  if (block.type !== 'section') return undefined;
  // "Where you'll meet it" is a short lead-in to the questions, so they share a stop.
  if (block.title === "Where you'll meet it") return { key: 'check', title: 'Check yourself' };
  if (block.title === 'Check yourself') return undefined;
  return { key: 'recap', title: block.title };
}

/** Split a lesson into steps. Every block is kept, in its original order. */
export function buildStops(lesson: Lesson): Stop[] {
  const stops: Stop[] = [];
  for (const block of lesson.blocks) {
    const start = stopStartingAt(block);
    if (start || !stops.length) stops.push({ ...(start ?? { key: '1', title: lesson.title }), blocks: [] });
    stops.at(-1)!.blocks.push(block);
  }
  return stops;
}

/** Read which stop an address asks for, including the older `#part-2` links. */
export function readStopAddress(lessonParam: string, querystring = ''): { slug: string; key: string } {
  const [slug, anchor = ''] = lessonParam.split('#');
  const asked = new URLSearchParams(querystring).get('part');
  const older = `${anchor}&${querystring}`.match(/\bpart-(\d+)/)?.[1];
  return { slug, key: asked || older || '' };
}

export function openingStop(
  stops: readonly Stop[],
  asked: string,
  done: readonly string[],
  complete: boolean,
): Stop {
  const wanted = stops.find(({ key }) => key === asked);
  if (wanted) return wanted;
  const choices = complete || done.length ? stops.filter(({ optional }) => !optional) : stops;
  return complete ? choices[0] : choices.find(({ key }) => !done.includes(key)) ?? choices.at(-1)!;
}
