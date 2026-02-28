// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

const color = (name: string) => {
  const hex = tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];
  if (!hex) throw new Error(`--${name} has no hex value`);
  return hex;
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('colours', () => {
  it.each([
    ['ink', 'paper'], ['green', 'paper'], ['red', 'paper'], ['blue', 'paper'], ['quiet', 'paper'],
    ['ink', 'pale'], ['quiet', 'pale'], ['ink', 'here'],
    ['paper', 'right'], ['paper', 'wrong'], ['paper', 'ink'],
  ])('%s is readable on %s', (text, background) => {
    expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the approved values', () => {
    expect(Object.fromEntries(['ink', 'green', 'red', 'blue', 'here', 'pale', 'quiet', 'right', 'wrong'].map((n) => [n, color(n)]))).toEqual({
      ink: '#10264a', green: '#00855a', red: '#d3302a', blue: '#1565c0', here: '#ffd21f',
      pale: '#e9eef4', quiet: '#5a6b85', right: '#00734d', wrong: '#a8231e',
    });
  });
});
