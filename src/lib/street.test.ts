import { describe, expect, it } from 'vitest';
import { litHomes } from './street';

describe('litHomes', () => {
  it.each([
    ['the best setting', 20, 500, [true, true, true, true, true]],
    ['where the dials start', 10, 800, [true, true, false, false, false]],
    ['a guess exactly $150 away', 10, 1100, [true, false, true, false, false]],
  ])('%s', (_, perSquareMetre, base, expected) => {
    expect(litHomes(perSquareMetre, base)).toEqual(expected);
  });
});
