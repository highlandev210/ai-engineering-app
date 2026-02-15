import type {
  Block,
  Lesson,
  LessonMeta,
  PartBlock,
  SectionBlock,
  ExampleBlock,
  DefinitionBlock,
  FigureBlock,
  QuestionBlock,
  RememberBlock,
  PartRecapItem,
  CheatSheetItem,
  TryThisSection,
  GlossaryItem,
  ResourceItem,
} from './schema';
import { looksLikeCode, readCode, startsCode } from './parseCode';
import { restoreCode } from './restoredCode';

const SECTION_TITLES = new Set([
  "Where you'll meet it",
  'Check yourself',
  'What to remember',
  'Recap and going further',
]);

const QUESTION_KINDS = new Map<string, QuestionBlock['kind']>([
  ['Your turn', 'your-turn'],
  ['Guess first', 'guess-first'],
]);

const DEF_BLOCKLIST = new Set(['In interviews', 'On the job', ...QUESTION_KINDS.keys()]);

// The source site's own links, which follow the last block of a lesson without a recap.
const FOOTER = /^(Next lesson\b|The last lesson in )/;

const NBSP = ' ';
const STEP_OP = /[=×÷≈≥≤±√∞+·]|−/; // a math operator signalling a worked-step computation

const hasNbsp = (s: string) => s.includes(NBSP);
// A worked step is a line carrying a computation (a math operator); the archive's
// nbsp usage is too irregular to rely on, so the operator alone marks a step.
const isStepLine = (t: string) => STEP_OP.test(t);

function isBoundary(t: string): boolean {
  return (
    /^Part \d+\.\s/.test(t) ||
    SECTION_TITLES.has(t) ||
    /^Example \d+\.\d+$/.test(t) ||
    t.startsWith('[Image description]') ||
    /^Figure \d+\b/.test(t) ||
    QUESTION_KINDS.has(t) ||
    FOOTER.test(t)
  );
}

/** The line holding an example's answer, or -1 if another block starts first. */
function findAnswer(lines: string[], from: number): number {
  for (let i = from; i < lines.length; i++) {
    const t = lines[i].trim();
    if (/^Answer\s/.test(t)) return i;
    if (isBoundary(t)) return -1;
  }
  return -1;
}

function isDefTerm(line: string, next: string | undefined): boolean {
  if (!next) return false;
  if (hasNbsp(line)) return false;
  if (/[.?:!,]$/.test(line)) return false;
  if (!/[A-Za-z]/.test(line)) return false;
  if (/^\d+$/.test(line)) return false;
  if (/^[A-D]\s/.test(line)) return false;
  const words = line.split(' ').filter(Boolean);
  if (words.length > 6 || line.length > 48) return false;
  if (looksLikeCode(line) || /[<>={}[\]$"*]|\/$/.test(line)) return false;
  if (looksLikeCode(next) || next.split(' ').length < 5) return false; // a meaning is a sentence
  if (DEF_BLOCKLIST.has(line) || isBoundary(line) || isBoundary(next) || startsCode(next)) return false;
  return true;
}

const nextNonEmpty = (lines: string[], from: number): number => {
  for (let i = from; i < lines.length; i++) if (lines[i].trim() !== '') return i;
  return lines.length;
};

/** Collect a contiguous run of A–D option lines, returning stripped texts. */
function collectOptions(lines: string[], from: number): { options: string[]; next: number } {
  const options: string[] = [];
  let i = from;
  while (i < lines.length) {
    const s = lines[i].trim();
    if (s === '') {
      i++;
      continue;
    }
    if (!/^[A-D]\b/.test(s)) break;
    options.push(s.replace(/^[A-D]\s+/, '').trim());
    i++;
    if (options.length === 4) break;
  }
  return { options, next: i };
}

function parseRemember(lines: string[], start: number): { block: RememberBlock; next: number } {
  let i = start;
  const nextNonEmptyLine = (idx: number): number => {
    while (idx < lines.length && lines[idx].trim() === '') idx++;
    return idx;
  };

  const isSectionHeader = (s: string): boolean => {
    return (
      s === 'Recap and going further' ||
      s === 'The lesson on one page' ||
      s === 'Try this' ||
      s === 'The words, in plain language' ||
      s === 'Watch' ||
      s === 'Read next' ||
      s.startsWith('Next lesson') ||
      s === 'Spotted a mistake?' ||
      s === '.' ||
      s.includes('overview — https://')
    );
  };

  const parts: PartRecapItem[] = [];
  i = nextNonEmptyLine(i);

  // 1. Part recaps: Back to part N, Title — URL
  while (i < lines.length) {
    const l = lines[i].trim();
    if (!l) {
      i++;
      continue;
    }
    const m = l.match(/^Back to part (\d+),?\s*(.*?)(?:\s*—\s*(https?:\/\/[^\s]+))?$/);
    if (!m) break;
    const partNum = parseInt(m[1], 10);
    const headerTitle = m[2].trim();
    i = nextNonEmptyLine(i + 1);

    let title = headerTitle;
    if (i < lines.length) {
      const nextL = lines[i].trim();
      if (
        nextL.toLowerCase() === headerTitle.toLowerCase() ||
        (nextL.length > 0 &&
          !isSectionHeader(nextL) &&
          !nextL.startsWith('Back to part') &&
          nextL.length < 70 &&
          !/[.?!]$/.test(nextL))
      ) {
        title = nextL;
        i = nextNonEmptyLine(i + 1);
      }
    }

    const summaryLines: string[] = [];
    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (s.startsWith('Back to part') || isSectionHeader(s)) break;
      summaryLines.push(s);
      i++;
    }

    parts.push({
      part: partNum,
      title,
      summary: summaryLines.join(' '),
    });
  }

  // 2. Cheat Sheet / "The lesson on one page"
  let cheatSheet: CheatSheetItem[] = [];
  i = nextNonEmptyLine(i);
  if (
    i < lines.length &&
    (lines[i].trim() === 'Recap and going further' || lines[i].trim() === 'The lesson on one page')
  ) {
    if (lines[i].trim() === 'Recap and going further') i = nextNonEmptyLine(i + 1);
    if (i < lines.length && lines[i].trim() === 'The lesson on one page') i = nextNonEmptyLine(i + 1);

    let currentGroup: CheatSheetItem | null = null;
    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (
        s === 'Try this' ||
        s === 'The words, in plain language' ||
        s === 'Watch' ||
        s === 'Read next' ||
        s.startsWith('Next lesson') ||
        s === 'Spotted a mistake?' ||
        s === '.' ||
        s.includes('overview — https://')
      ) {
        break;
      }
      if (/^[•\-\*]/.test(s)) {
        if (!currentGroup) {
          currentGroup = { heading: '', points: [] };
          cheatSheet.push(currentGroup);
        }
        currentGroup.points.push(s.replace(/^[•\-\*]\s*/, '').trim());
      } else {
        currentGroup = { heading: s, points: [] };
        cheatSheet.push(currentGroup);
      }
      i++;
    }
    cheatSheet = cheatSheet.filter((g) => g.points.length > 0 || g.heading);
  }

  // 3. Try this
  let tryThis: TryThisSection | undefined;
  i = nextNonEmptyLine(i);
  if (i < lines.length && lines[i].trim() === 'Try this') {
    i = nextNonEmptyLine(i + 1);
    let title = '';
    if (i < lines.length && !lines[i].trim().startsWith('•') && lines[i].trim() !== 'LOOK FOR') {
      title = lines[i].trim();
      i = nextNonEmptyLine(i + 1);
    }
    const descLines: string[] = [];
    let requirements = '';
    const lookFor: string[] = [];
    let inLookFor = false;

    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (
        s === 'The words, in plain language' ||
        s === 'Watch' ||
        s === 'Read next' ||
        s.startsWith('Next lesson') ||
        s === 'Spotted a mistake?' ||
        s === '.' ||
        s.includes('overview — https://')
      ) {
        break;
      }
      if (s.startsWith('You need:')) {
        requirements = s.replace(/^You need:\s*/, '').trim();
      } else if (s === 'LOOK FOR' || s.startsWith('LOOK FOR')) {
        inLookFor = true;
      } else if (/^[•\-\*]/.test(s)) {
        lookFor.push(s.replace(/^[•\-\*]\s*/, '').trim());
      } else if (!inLookFor) {
        descLines.push(s);
      }
      i++;
    }
    tryThis = {
      title,
      description: descLines.join(' '),
      requirements: requirements || undefined,
      lookFor,
    };
  }

  // 4. The words, in plain language (Glossary)
  let glossary: GlossaryItem[] = [];
  i = nextNonEmptyLine(i);
  if (i < lines.length && lines[i].trim() === 'The words, in plain language') {
    i = nextNonEmptyLine(i + 1);
    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (
        s === 'Watch' ||
        s === 'Read next' ||
        s.startsWith('Next lesson') ||
        s === 'Spotted a mistake?' ||
        s === '.' ||
        s.includes('overview — https://')
      ) {
        break;
      }
      const term = s;
      i = nextNonEmptyLine(i + 1);
      const defLines: string[] = [];
      while (i < lines.length) {
        const nextS = lines[i].trim();
        if (!nextS) {
          i++;
          continue;
        }
        if (
          nextS === 'Watch' ||
          nextS === 'Read next' ||
          nextS.startsWith('Next lesson') ||
          nextS === 'Spotted a mistake?' ||
          nextS === '.' ||
          nextS.includes('overview — https://')
        ) {
          break;
        }
        // Is nextS a new term?
        if (
          defLines.length > 0 &&
          !/[.?!:]$/.test(nextS) &&
          nextS.length < 80 &&
          !nextS.startsWith('•') &&
          i + 1 < lines.length &&
          /[.?!]$/.test(lines[i + 1].trim())
        ) {
          break;
        }
        defLines.push(nextS);
        i++;
      }
      glossary.push({ term, definition: defLines.join(' ') });
    }
  }

  // 5. Watch
  let watch: ResourceItem[] = [];
  i = nextNonEmptyLine(i);
  if (i < lines.length && lines[i].trim() === 'Watch') {
    i = nextNonEmptyLine(i + 1);
    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (
        s === 'Read next' ||
        s.startsWith('Next lesson') ||
        s === 'Spotted a mistake?' ||
        s === '.' ||
        s.includes('overview — https://')
      ) {
        break;
      }
      const urlMatch = s.match(/^(.*?)\s*—\s*(https?:\/\/[^\s]+)$/);
      if (urlMatch) {
        watch.push({ title: urlMatch[1].trim(), url: urlMatch[2].trim() });
      } else {
        watch.push({ title: s, url: '' });
      }
      i++;
    }
  }

  // 6. Read next
  let readNext: ResourceItem[] = [];
  i = nextNonEmptyLine(i);
  if (i < lines.length && lines[i].trim() === 'Read next') {
    i = nextNonEmptyLine(i + 1);
    while (i < lines.length) {
      const s = lines[i].trim();
      if (!s) {
        i++;
        continue;
      }
      if (
        s.startsWith('Next lesson') ||
        s === 'Spotted a mistake?' ||
        s === '.' ||
        s.includes('overview — https://')
      ) {
        break;
      }
      const urlMatch = s.match(/^(.*?)\s*—\s*(https?:\/\/[^\s]+)$/);
      if (urlMatch) {
        readNext.push({ title: urlMatch[1].trim(), url: urlMatch[2].trim() });
      } else {
        readNext.push({ title: s, url: '' });
      }
      i++;
    }
  }

  // 7. Consume trailing footer noise
  while (i < lines.length) {
    const s = lines[i].trim();
    if (
      s.startsWith('Next lesson') ||
      s.includes('overview — https://') ||
      s === 'Spotted a mistake?' ||
      s === '.' ||
      s === ''
    ) {
      i++;
    } else {
      break;
    }
  }

  const block: RememberBlock = {
    type: 'remember',
    parts,
    cheatSheet: cheatSheet.length ? cheatSheet : undefined,
    tryThis: tryThis ? tryThis : undefined,
    glossary: glossary.length ? glossary : undefined,
    watch: watch.length ? watch : undefined,
    readNext: readNext.length ? readNext : undefined,
  };

  return { block, next: i };
}

export function parseLesson(raw: string, meta: LessonMeta): Lesson {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');

  // --- header ---
  const titleLine = lines[0] ?? '';
  const sep = titleLine.indexOf('·');
  const title =
    (sep >= 0 ? titleLine.slice(sep + 1) : titleLine).trim() || (meta.title ?? '');

  let access: string | undefined;
  for (let i = 1; i < Math.min(lines.length, 8); i++) {
    const l = lines[i].trim();
    if (l === 'Free') {
      access = 'Free';
      break;
    }
    if (l.startsWith('Access:')) {
      access = l.slice('Access:'.length).trim();
      break;
    }
  }

  let standfirst: string | undefined;
  let bodyStart = lines.length;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === title && title !== '') {
      const j = nextNonEmpty(lines, i + 1);
      if (j < lines.length) {
        standfirst = lines[j].trim();
        bodyStart = j + 1;
      }
      break;
    }
  }

  // --- body walker ---
  const blocks: Block[] = [];
  let inRecap = false; // inside the terminal "What to remember" section
  let prose: string[] = [];
  const flush = () => {
    if (prose.length) {
      blocks.push({ type: 'prose', text: prose.join('\n') });
      prose = [];
    }
  };

  let i = bodyStart;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (t === '') {
      i++;
      continue;
    }

    if (FOOTER.test(t)) break;

    // Part heading (+ goal)
    const partMatch = t.match(/^Part (\d+)\.\s*(.+)$/);
    if (partMatch) {
      flush();
      const block: PartBlock = { type: 'part', n: Number(partMatch[1]), title: partMatch[2].trim() };
      const gj = nextNonEmpty(lines, i + 1);
      if (gj < lines.length) {
        block.goal = lines[gj].trim();
        i = gj + 1;
      } else i++;
      blocks.push(block);
      continue;
    }

    // Section heading
    if (SECTION_TITLES.has(t)) {
      flush();
      const block: SectionBlock = { type: 'section', title: t };
      blocks.push(block);
      if (t === 'What to remember' || t === 'Recap and going further') {
        const { block: remBlock, next } = parseRemember(lines, i + 1);
        blocks.push(remBlock);
        i = next;
        continue;
      }
      i++;
      continue;
    }

    // Example
    if (/^Example \d+\.\d+$/.test(t)) {
      flush();
      const ex: ExampleBlock = { type: 'example', label: t, steps: [] };
      let j = nextNonEmpty(lines, i + 1);
      if (j < lines.length) {
        ex.title = lines[j].trim();
        j = j + 1;
      }
      const answerAt = findAnswer(lines, j);
      if (answerAt > 0) {
        // With an answer at the end, the first line is the question and the rest are steps.
        const [setup, ...rest] = lines.slice(j, answerAt).map((l) => l.trim()).filter(Boolean);
        if (setup) ex.setup = setup;
        for (const text of rest) {
          const last = ex.steps.at(-1);
          if (last && /^[-?a-z]/.test(text) && !/[.!?:]$/.test(last.text)) last.text += ` ${text}`;
          else ex.steps.push({ text });
        }
        ex.answer = lines[answerAt].trim().replace(/^Answer\s+/, '').trim();
        blocks.push(ex);
        i = answerAt + 1;
        continue;
      }
      while (j < lines.length) {
        const s = lines[j].trim();
        if (s === '') {
          j++;
          continue;
        }
        if (isBoundary(s)) break;
        if (isStepLine(s)) {
          ex.steps.push({ text: s });
          j++;
          continue;
        }
        if (ex.steps.length === 0) {
          ex.setup = ex.setup ? `${ex.setup} ${s}` : s;
          j++;
          continue;
        }
        break; // commentary after the steps ends the example
      }
      blocks.push(ex);
      i = j;
      continue;
    }

    // Figure from an [Image description] line, optionally followed by a Figure caption
    if (t.startsWith('[Image description]')) {
      flush();
      const fig: FigureBlock = {
        type: 'figure',
        caption: '',
        imageDescription: t.replace(/^\[Image description\]\s*/, '').trim(),
      };
      const fj = nextNonEmpty(lines, i + 1);
      const fcap = fj < lines.length ? lines[fj].trim() : '';
      const m = fcap.match(/^(Figure \d+)\s+(.+)$/);
      if (m) {
        fig.figureLabel = m[1];
        fig.caption = m[2].trim();
        i = fj + 1;
      } else {
        i++;
      }
      blocks.push(fig);
      continue;
    }

    // Standalone Figure caption
    const figMatch = t.match(/^(Figure \d+)\s+(.+)$/);
    if (figMatch) {
      flush();
      blocks.push({ type: 'figure', figureLabel: figMatch[1], caption: figMatch[2].trim() });
      i++;
      continue;
    }

    // "Your turn" or "Guess first" question
    const kind = QUESTION_KINDS.get(t);
    if (kind) {
      flush();
      const pj = nextNonEmpty(lines, i + 1);
      const prompt = pj < lines.length ? lines[pj].trim() : '';
      const { options, next } = collectOptions(lines, pj + 1);
      blocks.push({ type: 'question', kind, prompt, options });
      i = next;
      continue;
    }

    // Numbered "Check yourself" question
    if (/^\d+$/.test(t)) {
      const pj = nextNonEmpty(lines, i + 1);
      const oj = nextNonEmpty(lines, pj + 1);
      if (oj < lines.length && /^A\s/.test(lines[oj].trim())) {
        flush();
        const prompt = lines[pj].trim();
        const { options, next } = collectOptions(lines, oj);
        blocks.push({ type: 'question', kind: 'check', prompt, options });
        i = next;
        continue;
      }
    }

    const code = readCode(lines, i, isBoundary);
    if (code) {
      flush();
      blocks.push(restoreCode(meta.id, code.block));
      i = code.next;
      continue;
    }

    // Definition callout (term + body + optional formula)
    const nxt = nextNonEmpty(lines, i + 1);
    const nxtLine = nxt < lines.length ? lines[nxt].trim() : undefined;
    if (!inRecap && isDefTerm(t, nxtLine)) {
      flush();
      const def: DefinitionBlock = { type: 'definition', term: t, body: nxtLine! };
      let after = nextNonEmpty(lines, nxt + 1);
      const afterLine = after < lines.length ? lines[after].trim() : '';
      if (afterLine && hasNbsp(afterLine) && afterLine.length < 70 && !isBoundary(afterLine)) {
        def.formula = afterLine;
        i = after + 1;
      } else {
        i = nxt + 1;
      }
      blocks.push(def);
      continue;
    }

    prose.push(t);
    i++;
  }
  flush();

  if (blocks.length === 0) {
    const fallback = standfirst ?? raw.trim();
    if (fallback) blocks.push({ type: 'prose', text: fallback });
  }

  return {
    id: meta.id,
    collectionId: meta.collectionId,
    moduleSlug: meta.moduleSlug,
    number: meta.number,
    slug: meta.slug,
    title,
    standfirst,
    access,
    blocks,
  };
}
