import type { CodeBlock } from './schema';

const FENCE = /^```\s*([\w-]+)?\s*$/;
const LANGUAGE = /,\s+in (Python|SQL|Bash|shell|JavaScript|TypeScript)\.?$/i;
const TERMINAL = /^\$\s+[A-Za-z_./~{]/;
const TERMINAL_OUTPUT = /^(?:\/\S*|\?\? |[0-9a-f]{7,}\s|\[\w|[Mm]ode\s|[0-9]+(?:\s|$)|[A-Za-z0-9_.-]+\s{2,}\S|[.FE]+\s+\[\s*\d+%\]|={3,}|_{3,}|>\s|E\s|\S+\.py:\d+:\s|FAILED\b|PASSED\b)/;
const PYTHON_START = /^(?:from\s+[\w.]+\s+import\b|import\s+[\w.]+(?:\s+as\s+\w+|\s*,\s*[\w.]+)*\s*(?:#.*)?$|(?:async\s+)?def\s+\w+\s*\(|class\s+\w+\s*[:(])/;
const PYTHON_CALL = /^(?:await\s+)?[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\s*\(/;
const PYTHON_ASSIGN = /^[A-Za-z_]\w*(?:(?:\.[A-Za-z_]\w*)|(?:\[[^\]]*\]))*(?:\s*,\s*[A-Za-z_]\w*)*\s*(?::\s*[\w[\], .]+)?\s*(?:[+*/%-]?=(?!=))/;
const PYTHON_CONTROL = /^(?:(?:async\s+)?(?:for|with)|while|if|elif|except|match|case)\s+.+:\s*(?:#.*)?$|^(?:try|else|finally|for|pass|break|continue)\s*:?\s*(?:#.*)?$|^(?:return|raise|yield|assert|del)\s+/;
const SQL_LINE = /^(?:SELECT|DISTINCT|FROM|WHERE|(?:LEFT|RIGHT|INNER|OUTER|CROSS)\s+JOIN|JOIN|ON|AND|OR|GROUP BY|HAVING|ORDER BY|LIMIT|OFFSET|CREATE|INSERT|UPDATE|DELETE|VALUES|EXPLAIN(?: QUERY PLAN)?|WITH|UNION|OVER|PARTITION BY)\b/;

const isPython = (line: string) =>
  /^\s+\S/.test(line) || /^(?:#|@\w|[)\]}])/.test(line) || PYTHON_START.test(line) ||
  PYTHON_CALL.test(line) || PYTHON_ASSIGN.test(line) || PYTHON_CONTROL.test(line) ||
  /^for\s+\w+(?:\s*,\s*\w+)*\s+in\s+[[(]/.test(line);

// Lines of scripts, settings files and command output that can't be a sentence or a term.
const PLAIN_CODE = new RegExp([
  /#!|##? \S|"""/, // comments and headings inside a file
  /diff --git |index [0-9a-f]+\.\.|(?:---|\+\+\+) [ab]\/|@@ |[+-]$|\+\S|-(?:for|print|import) |- \S/, // diffs and lists
  /commit [0-9a-f]{7,}|(?:Author|Date): |Updating [0-9a-f]+\.\.|(?:From|To) \/|[0-9a-f]{7}\.\.[0-9a-f]{7}/, // git
  /[|*][|\\/* ]*(?:[0-9a-f]{7} .*)?$|\* [\w-]+$|\S+ +\| +\d+ [+-]+$|(?:hint|error|fatal): /,
  /On branch |Changes (?:not staged|to be)|\(use "git |modified: |no changes added|Dropp(?:ed)?\b/,
  /\[[\w.-]+\]$|[\w.-]+ = ["[]|[\w.-]+==\d/, // settings and pinned versions
  /[A-Za-z_]\w*=["$\d]|set -\w|echo ["$]|chmod /, // shell
  /FROM \S+:\S+$|WORKDIR \/|COPY \S+ \S+$|RUN (?:pip|python|apt|npm) |ENV \w+=|EXPOSE \d|CMD \[/, // Dockerfile
  /[├└│]/, // folder trees
  /HTTP\/1\.1 |(?:GET|POST|PUT|PATCH|DELETE) \/\S* HTTP|(?:date|server|content-length|content-type|host|user-agent|accept): /, // HTTP
  /[{}]|\],?$|\[\{|"[\w-]+": |"[^"]*",?$|<\||.*\S<\|\w+\|>$/, // JSON and chat markers
  /INFO: |Collecting |Downloading |Installing collected |Successfully installed |\.\.\.$/, // tools
  /\w+(?:\[\w+\])? = (?:\{\}|\[\]|\w+\([^)]*\))$|for \w+(?:, \w+)* in \S.*:$|with open\(|print\(/, // short Python sketches
  /SELECT \S.* FROM |ORDER BY \S/,
  /[\w ]{2,20}: \d+$/, // a count
].map(({ source }) => `^(?:${source})`).join('|'), 'i');
/** A setting such as "runs: 5", or a heading in capitals such as "LIMITS: 15 tool calls." */
const SETTING = /^(?:[a-z_]+:(?: |$)|[A-Z][A-Z ]{3,}: )/;
/** A file name or pattern by itself. It's code among other code, but could also be a term. */
const PATH = /^[\w*.-]*[./*][\w*./-]*$/;
const FILE_NAME = /^[\w/-]+\.(?:py|sh|toml|txt|json|ya?ml|md|sql)$/;
/** A short heading between a diff and the next command, such as "Two changes, two commits". */
const CAPTION = /^[A-Z][a-z]+,?(?: [\w.,'-]+){2,9}$/;
const SENTENCE = /^["“]?[A-Z].*[a-z)]["”]?[.?!]$/;

/** Whether a line is plainly part of a script, a file or what a command printed. */
export function looksLikeCode(line: string) {
  const isSentence = SENTENCE.test(line) && line.split(' ').length > 5 && !line.startsWith('INFO: ');
  return SETTING.test(line) || (PLAIN_CODE.test(line) && !isSentence);
}

/** Where the run of code lines starting at `start` ends. */
function endOfPlainCode(lines: string[], start: number, boundary: (line: string) => boolean) {
  let end = start;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || boundary(line) || TERMINAL.test(line)) break;
    // A name followed by a sentence is a term, even after code.
    const isTerm = SENTENCE.test(lines[i + 1]?.trim() ?? '') && !/\/$|\*/.test(line);
    const isOutput = i > start &&
      ((line === 'Fast-forward' && /^Updating /.test(lines[i - 1])) || /^[a-z]+(?: [a-z]+){0,2}$/.test(line));
    const isNextFile = i > start && FILE_NAME.test(line);
    const inFile = (PATH.test(line) && !isTerm && !isNextFile) || /^\s+\S/.test(lines[i]);
    if (!looksLikeCode(line) && !isOutput && !inFile) break;
    end = i + 1;
  }
  return end;
}

/** A script or file shown without a language, usually under its name. */
function readPlain(lines: string[], start: number, boundary: (line: string) => boolean) {
  const first = lines[start].trim();
  const next = lines[start + 1]?.trim() ?? '';
  const captioned = !looksLikeCode(first) && !SENTENCE.test(first) && !first.endsWith(':') && first.length <= 70 && !boundary(next) &&
    (looksLikeCode(next) || (PATH.test(next) && endOfPlainCode(lines, start + 1, boundary) > start + 2));
  if (!captioned && !looksLikeCode(first)) return undefined;
  const begin = captioned ? start + 1 : start;
  const end = endOfPlainCode(lines, begin, boundary);
  if (end === begin || (!captioned && end === begin + 1)) return undefined;
  const text = lines.slice(begin, end).join('\n').trimEnd();
  const block: CodeBlock = {
    type: 'code',
    text,
    ...(/^#!.*\b(?:ba)?sh$/.test(lines[begin]) && { lang: 'bash' }),
    ...(captioned && { title: first }),
    ...(archiveCutoff(text) && { excerpt: true }),
  };
  return { block, next: end };
}

export function startsCode(line: string) {
  return FENCE.test(line) || PYTHON_START.test(line) || TERMINAL.test(line) || LANGUAGE.test(line);
}

function nextContent(lines: string[], index: number) {
  while (index < lines.length && lines[index].trim() === '') index++;
  return index;
}

function pythonState() {
  const brackets: string[] = [];
  let triple = '';
  let incompleteLine = false;
  return {
    get inMultilineString() { return triple !== ''; },
    get incomplete() { return triple !== '' || brackets.length > 0 || incompleteLine; },
    read(line: string) {
      let quote = triple;
      for (let i = 0; i < line.length; i += 1) {
        const char = line[i];
        if (quote) {
          if (char === '\\') i += 1;
          else if (line.startsWith(quote, i)) {
            i += quote.length - 1;
            quote = '';
          }
          continue;
        }
        if (char === '#') break;
        if (char === '"' || char === "'") {
          quote = line.startsWith(char.repeat(3), i) ? char.repeat(3) : char;
          i += quote.length - 1;
        } else if ('([{'.includes(char)) {
          brackets.push(char);
        } else if (')]}'.includes(char) && brackets.at(-1) === '([{'[')]}'.indexOf(char)]) {
          brackets.pop();
        }
      }
      triple = quote.length === 3 ? quote : '';
      incompleteLine = quote.length === 1 || /\\\s*$/.test(line);
    },
  };
}

function archiveCutoff(text: string) {
  // The text export cuts long blocks near 510 characters, sometimes on whitespace.
  const length = Array.from(text).length;
  return length >= 506 && length <= 511;
}

function readTerminal(lines: string[], start: number, boundary: (line: string) => boolean) {
  let end = start;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || boundary(line)) break;
    if (TERMINAL.test(line) || TERMINAL_OUTPUT.test(line) || /^\s+\S/.test(lines[i])) {
      end = i + 1;
      continue;
    }
    if (i > start && endOfPlainCode(lines, i, boundary) > i && looksLikeCode(line)) {
      end = endOfPlainCode(lines, i, boundary);
      i = end - 1;
      continue;
    }
    if (CAPTION.test(line) && /^[+-]/.test(lines[i - 1] ?? '')) break;
    const following = lines.slice(i + 1, i + 5).find((candidate) =>
      !candidate.trim() || boundary(candidate.trim()) || TERMINAL.test(candidate),
    );
    if (!following || !TERMINAL.test(following) || line.length > 100) break;
    end = i + 1;
  }
  const text = lines.slice(start, end).join('\n').trimEnd();
  return { block: { type: 'code', lang: 'terminal', text, ...(archiveCutoff(text) && { excerpt: true }) } as CodeBlock, next: end };
}

export function readCode(
  lines: string[], start: number, boundary: (line: string) => boolean,
): { block: CodeBlock; next: number } | undefined {
  const first = lines[start].trim();
  const fence = first.match(FENCE);
  if (fence) {
    const end = lines.findIndex((line, index) => index > start && line.trim() === '```');
    const text = lines.slice(start + 1, end === -1 ? lines.length : end).join('\n');
    return { block: { type: 'code', text, lang: fence[1]?.toLowerCase(), ...(end === -1 && { excerpt: true }) }, next: end === -1 ? lines.length : end + 1 };
  }
  if (TERMINAL.test(first)) return readTerminal(lines, start, boundary);

  const caption = first.match(LANGUAGE);
  const begin = caption ? nextContent(lines, start + 1) : start;
  const initial = lines[begin]?.trim() ?? '';
  const lang = caption?.[1].toLowerCase() ?? 'python';
  if (caption && TERMINAL.test(initial)) {
    const result = readTerminal(lines, begin, boundary);
    return { ...result, block: { ...result.block, title: first } };
  }
  const python = lang === 'python' || PYTHON_START.test(initial);
  const sql = !python && lang === 'sql';
  if (!caption && !PYTHON_START.test(first)) return readPlain(lines, start, boundary);
  if ((!python || !isPython(lines[begin] ?? '')) && (!sql || !SQL_LINE.test(initial))) return undefined;

  const state = pythonState();
  const buf: string[] = [];
  let end = begin;
  for (let i = begin; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (boundary(line)) break;
    if (!line) {
      const next = lines[nextContent(lines, i + 1)] ?? '';
      if (python ? !isPython(next) : !SQL_LINE.test(next.trim())) break;
    } else if (python) {
      const stringLine = state.inMultilineString && (SQL_LINE.test(line) || /^(?:"""|''')/.test(line));
      if (!isPython(raw) && !stringLine) break;
    } else if (!SQL_LINE.test(line) && !/^\s+\S|^(?:--|[);])/.test(raw)) break;

    buf.push(raw);
    if (python) state.read(raw);
    end = i + 1;
  }
  const text = buf.join('\n').trimEnd();
  if (!text) return undefined;
  const lastLine = buf.findLast((line) => line.trim())?.trim() ?? '';
  const excerpt = archiveCutoff(text) || (python && (state.incomplete || /^(?:for|if|while|else|try|def|class)$|:\s*$/.test(lastLine)));
  return {
    block: { type: 'code', text, lang: python ? 'python' : 'sql', ...(caption && { title: first }), ...(excerpt && { excerpt: true }) },
    next: end,
  };
}
