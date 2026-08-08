import { modelFor } from './figures/classicalML';

/** How close a guess has to be, in dollars of monthly rent. */
const CLOSE_ENOUGH = 150;

/** Which of the five homes light up for a setting of the two dials. */
export function litHomes(perSquareMetre: number, base: number): boolean[] {
  return modelFor(perSquareMetre, base).rows.map(({ residual }) => Math.abs(residual) <= CLOSE_ENOUGH);
}
