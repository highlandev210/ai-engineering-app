import { describe, expect, it } from 'vitest';
import { readCode } from './parseCode';

const parse = (source: string) => readCode(source.split('\n'), 0, (line) => line === 'Check yourself');

describe('archived code', () => {
  it('keeps comments, blank lines, method calls, and indentation together', () => {
    const code = `import pandas as pd
# Read the file.
rows = pd.read_csv("flats.csv")

def train(model):
    model.fit(rows)
    return model
model.score(rows)
print("finished")`;
    const result = parse(`Fit a model, in Python\n${code}\nThe model is ready.`);
    expect(result?.block).toEqual({ type: 'code', lang: 'python', title: 'Fit a model, in Python', text: code });
    expect(result?.next).toBe(code.split('\n').length + 1);
  });

  it('keeps SQL inside a Python multiline string', () => {
    const code = `import sqlite3
query = """
SELECT id, placed_on
FROM orders
WHERE total > 50
"""
print(query)`;
    expect(parse(`Find an order, in SQL\n${code}\nThis query uses a filter.`)?.block).toMatchObject({ lang: 'python', text: code });
  });

  it('labels an unfinished statement without consuming the next paragraph', () => {
    const result = parse('import numpy as np\nnp.array([40, 50,\nThe next section discusses the data.');
    expect(result).toEqual({
      block: { type: 'code', lang: 'python', text: 'import numpy as np\nnp.array([40, 50,', excerpt: true },
      next: 2,
    });
  });

  it('keeps terminal output and tracebacks together', () => {
    const source = '$ pytest -q\n.F     [100%]\n=========== FAILURES ===========\n    def test_words():\n>       assert words == 4\nE       assert 3 == 4\nFAILED tests/test_words.py';
    const result = parse(`${source}\nThe test found a counting error.`);
    expect(result?.block).toEqual({ type: 'code', lang: 'terminal', text: source });
  });
});
