import { describe, expect, it } from 'vitest';
import { parseLesson } from './parseLesson';
import type { Block, CodeBlock, DefinitionBlock, Lesson } from './schema';

const meta = { id: 'courses/x/01', collectionId: 'ai', moduleSlug: 'x', number: '01', slug: '01' };
const parse = (...body: string[]): Block[] =>
  parseLesson(['Course · T', 'Source: https://example.com', 'Free', '', 'T', '', 'About T.', '', ...body].join('\n'), meta).blocks;
const words = 'A name that points at a commit and moves forward each time you commit on it.';

describe('scripts and files', () => {
  it('keeps a script whole, with its file name above it', () => {
    const script = ['#!/usr/bin/env bash', '# Summarise a web server log: ./report.sh access.log', 'set -euo pipefail', 'log="$1"',
      'total=$(wc -l < "$log")', 'errors=$(grep -c \' 500 \' "$log" || true)', 'echo "requests: $total"', 'echo "server errors: $errors"'];
    const blocks = parse('report.sh', ...script, 'Running it, and making it fail', '$ chmod +x report.sh');
    expect(blocks[0]).toEqual({ type: 'code', lang: 'bash', title: 'report.sh', text: script.join('\n') });
    expect(blocks[1]).toEqual({ type: 'prose', text: 'Running it, and making it fail' });
    expect(blocks[2]).toMatchObject({ type: 'code', lang: 'terminal' });
  });

  it.each([
    ['.gitignore', ['# Python', '.venv/', '__pycache__/', '*.pyc', '# Secrets and local settings', '.env', 'data/', '*.pt']],
    ['.dockerignore', ['.venv/', '__pycache__/', '*.pyc', '.env', '.git/']],
    ['Dockerfile', ['FROM python:3.12-slim', 'WORKDIR /app', 'COPY requirements.txt .', 'RUN pip install --no-cache-dir -r requirements.txt', 'ENV PYTHONUNBUFFERED=1', 'EXPOSE 8000']],
    ['pyproject.toml', ['[project]', 'name = "textstats"', 'dependencies = []']],
    ['One task in an agent eval suite (sketch)', ['task: refund_5521', 'start:', '  database: fixtures/orders.sql', '  user_message: "I was charged twice."', 'runs: 5', 'check_outcome:', '  - payments.refunds(order=5521) == [40.00]']],
    ['A brief for one helper (sketch)', ['TASK: Collect reviews of Lumo Desk from the last 12 months.', 'RETURN: at most 300 words:', '  - 3 most common complaints, each with one link', 'LIMITS: 15 tool calls. If sources disagree, say so.']],
    ['What Qwen2.5 reads', ['<|im_start|>system', 'You are a bike shop\'s help desk.<|im_end|>', '<|im_start|>user', 'Do you fix flat tyres?<|im_end|>']],
    ['Loading GloVe into a dictionary (sketch)', ['vecs = {}', 'with open("glove.txt") as f:', '    for line in f:', '        word, *nums = line.split()', 'print(len(vecs))']],
    ['The project\'s files', ['textstats/', '├── pyproject.toml', '└── tests/']],
  ])('keeps %s whole', (title, lines) => {
    const blocks = parse(title, ...lines, words);
    expect(blocks).toEqual([{ type: 'code', title, text: lines.join('\n') }, { type: 'prose', text: words }]);
  });
});

describe('what a command prints', () => {
  it('stays with the command', () => {
    const diff = ['$ git diff README.md', 'diff --git a/README.md b/README.md', 'index 737ddaf..6cbb648 100644', '--- a/README.md',
      '+++ b/README.md', '@@ -1,3 +1,5 @@', ' # textstats', ' Count the words in a text file.', '+', '+Usage: python3 count.py notes.txt'];
    expect(parse(...diff, 'Two changes, two commits', '$ git add count.py')[0]).toEqual({ type: 'code', lang: 'terminal', text: diff.join('\n') });
    const plain = ['$ git switch main', "Switched to branch 'main'", '$ tail -n 1 data/reviews.txt', 'Good value, solid build.', '$ git branch'];
    expect(parse(...plain)).toEqual([{ type: 'code', lang: 'terminal', text: plain.join('\n') }]);
    const merge = ['$ git merge top-words', 'Updating a24cc41..614e29e', 'Fast-forward', ' count.py | 3 ++-'];
    expect(parse(...merge, 'Merge commit', words)).toEqual([
      { type: 'code', lang: 'terminal', text: merge.join('\n') },
      { type: 'definition', term: 'Merge commit', body: words },
    ]);
  });
});

describe('real definitions', () => {
  it.each(['.gitignore', 'Fast-forward', 'Pass@k and pass^k', 'NULL', 'In practice'])('keeps %s', (term) => {
    expect(parse(term, words)).toEqual([{ type: 'definition', term, body: words }]);
  });

  it('finds the term after a line the archive cut off', () => {
    expect(parse('ORDER', 'Window function', words)).toContainEqual({ type: 'definition', term: 'Window function', body: words });
  });

  const files = import.meta.glob<Lesson>('./generated/lessons/*.json', { eager: true, import: 'default' });
  it('has no code in any lesson', () => {
    const cards = Object.values(files).flatMap(({ id, blocks }) =>
      blocks.filter((block): block is DefinitionBlock => block.type === 'definition').map((block) => ({ id, ...block })));
    const odd = cards.filter(({ term, body }) =>
      /[<>={}[\]$"├└│]|^[#+*-]|^\w+: /.test(term) || body.split(' ').length < 5 || /^[#+\-*{}[\]├└│]|==\d/.test(body));
    expect(cards.length).toBeGreaterThan(450);
    expect(odd.map(({ id, term, body }) => `${id} | ${term} => ${body.slice(0, 40)}`)).toEqual([]);
  });

  it('shows the script from Toolkit 2 as one script', () => {
    const script = files['./generated/lessons/courses__engineering-toolkit__02.json'].blocks
      .find((block): block is CodeBlock => block.type === 'code' && block.title === 'report.sh');
    expect(script?.text.split('\n')).toHaveLength(8);
  });
});
