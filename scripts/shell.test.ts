// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const file = (path: string) => new URL(`../${path}`, import.meta.url);
const html = readFileSync(file('index.html'), 'utf8');

it('asks search engines to stay away', () => {
  expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  expect(existsSync(file('public/robots.txt'))).toBe(true);
  expect(readFileSync(file('public/robots.txt'), 'utf8')).toBe('User-agent: *\nDisallow: /\n');
});

it('says what the app is before it loads', () => {
  expect(html).toContain('<meta name="description" content="Learn AI engineering one short step at a time." />');
  expect(html).toMatch(/<title>[^<]+ \| AI Engineering<\/title>/);
});
