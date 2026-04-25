import { describe, expect, it } from 'vitest';
import { flats } from '../lib/figures/classicalML';
import { answers } from './answers';

// Every answer that comes from a sum, worked out again here.

const answer = (lesson: string, id: string) => {
  const review = answers[`courses/${lesson}`].find((question) => question.id === id);
  if (!review) throw new Error(`No answer ${id} in ${lesson}`);
  return review.correctOption;
};
const { ln, e } = { ln: Math.log, e: Math.exp };
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const mean = (values: number[]) => sum(values) / values.length;
const sigmoid = (z: number) => 1 / (1 + e(-z));
const gini = (share: number) => 1 - share ** 2 - (1 - share) ** 2;
const money = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`;

describe('Classical ML 01', () => {
  it('flat D', () => {
    const guess = 18 * 80 + 50 * 2 + 450;
    expect(answer('classical-ml/01', 'flat-d-prediction')).toBe(`${money(guess)}, so ${money(2200 - guess)} too low`);
  });
});

describe('Classical ML 02', () => {
  const areas = flats.map(({ area }) => area);
  const rents = flats.map(({ rent }) => rent);
  const step = (w: number, b: number, rate: number) => {
    const residuals = flats.map(({ area, rent }) => rent - (w * area + b));
    return {
      w: w + rate * 2 * mean(residuals.map((r, i) => r * areas[i])),
      b: b + rate * 2 * mean(residuals),
      mse: mean(residuals.map((r) => r ** 2)),
      residuals,
    };
  };

  it('squared errors and fit', () => {
    expect(300 ** 2 / 5 / 60 ** 2).toBe(5);
    expect(answer('classical-ml/02', 'squared-errors')).toBe('P, five times higher');
    expect(answer('classical-ml/02', 'r-squared')).toBe(String(+(1 - 60_000 / 50_000).toFixed(1)).replace('-', '−'));
    expect(answer('classical-ml/02', 'mean-point')).toContain(`(${mean(areas)}, ${mean(rents).toLocaleString('en-US')})`);
  });
  it('gradient descent', () => {
    const next = step(15, 500, 0.0001);
    expect(next.residuals).toEqual([250, 150, 300, 500, 450]);
    expect(answer('classical-ml/02', 'gradient-step')).toBe(next.w.toFixed(2));

    const misses = [];
    for (let i = 0, now = { w: 15, b: 500 }; i < 5; i += 1) {
      const moved = step(now.w, now.b, 0.001);
      misses.push(moved.mse);
      now = moved;
    }
    expect(misses).toEqual(misses.toSorted((a, b) => a - b));
    expect(misses.at(-1)! / misses[0]).toBeGreaterThan(1000);
    expect(answer('classical-ml/02', 'learning-rate')).toContain('the MSE explodes');
  });
  it('least squares', () => {
    const [x, y] = [[0, 1, 2, 3], [1, 3, 2, 6]];
    const slope = sum(x.map((v, i) => (v - mean(x)) * (y[i] - mean(y)))) / sum(x.map((v) => (v - mean(x)) ** 2));
    expect(answer('classical-ml/02', 'least-squares')).toBe(`Slope ${slope.toFixed(1)}, intercept ${(mean(y) - slope * mean(x)).toFixed(1)}`);
  });
});

describe('Classical ML 03', () => {
  it('the noise floor', () => {
    expect(answer('classical-ml/03', 'noise-floor')).toContain(String(0.5 ** 2));
  });
});

describe('Classical ML 04', () => {
  it('weights that cancel', () => {
    expect(950 - 81 * 12).toBe(-22);
    expect(answer('classical-ml/04', 'cancelling-weights')).toContain('$22 less');
    expect(Math.round(-212 + 21.6 * 10.764)).toBe(21);
    expect(answer('classical-ml/04', 'two-area-columns')).toContain('About $20 more');
  });
  it('ridge and lasso', () => {
    expect(answer('classical-ml/04', 'ridge-shrink')).toMatch(new RegExp(`^${(6 * 50) / (50 + 25)}:`));
    const push = (w: number) => Math.sign(w) * Math.max(0, Math.abs(w) - 1);
    const [a, b, c] = [5, 1.5, -0.8].map(push);
    expect(answer('classical-ml/04', 'lasso-push')).toBe(`${a}, ${b} and ${Math.abs(c)}`);
    const cost = { '20 and −10': 500, '10 and 0': 100, '5 and 5': 50, '−5 and 15': 250 };
    expect(answer('classical-ml/04', 'identical-columns')).toBe(Object.entries(cost).sort((x, y) => x[1] - y[1])[0][0]);
  });
});

describe('Classical ML 05', () => {
  it('probabilities', () => {
    const z = -1 - 0.1 * 24 + 0.7 * 2 - 0.9;
    expect(z).toBeCloseTo(-2.9);
    expect(answer('classical-ml/05', 'customer-e')).toBe(`About ${sigmoid(z).toFixed(2)}`);
    const odds = e(0.7);
    expect(answer('classical-ml/05', 'one-more-ticket')).toBe(`About ${(odds / (1 + odds)).toFixed(2)}`);
    expect(answer('classical-ml/05', 'sum-of-zero')).toContain(String(sigmoid(0)));
    expect(answer('classical-ml/05', 'autopay-weight')).toContain(`${e(-0.9).toFixed(2)} times the odds`);
    expect(answer('classical-ml/05', 'fraud-band')).toContain(`${(900 / 2000) * 100}% fraud`);
  });
  it('log losses', () => {
    expect(answer('classical-ml/05', 'three-customers')).toBe(`About ${mean([0.8, 0.9, 0.05].map((p) => -ln(p))).toFixed(2)}`);
    const [p, q] = [-ln(1 - 0.6), -ln(1 - 0.99)];
    expect(answer('classical-ml/05', 'confident-mistake')).toContain(`${q.toFixed(2)} against ${p.toFixed(2)}`);
    expect(Math.round(q / p)).toBe(5);
  });
});

describe('Classical ML 06', () => {
  it('confusion matrices', () => {
    const accuracy = ((1945 + 15) / 2000) * 100;
    expect(answer('classical-ml/06', 'fraud-matrix')).toBe(`15 caught; ${accuracy}%, below the ${(1980 / 2000) * 100}% of never flagging`);
    const [p, r] = [30 / 40, 30 / 50];
    expect(answer('classical-ml/06', 'forty-flags')).toBe(`${p.toFixed(2)}, ${r.toFixed(2)} and ${((2 * p * r) / (p + r)).toFixed(2)}`);
  });
  it('pairs, costs and rare fraud', () => {
    const pairs = [0.8, 0.3].flatMap((yes) => [0.6, 0.4, 0.2].map((no) => yes > no));
    const wins = pairs.filter(Boolean).length;
    expect(answer('classical-ml/06', 'six-pairs')).toBe(`${(wins / pairs.length).toFixed(2)}: ${wins} of the ${pairs.length} pairs are in order`);
    expect(answer('classical-ml/06', 'ten-and-ninety')).toBe(String(10 / (10 + 90)));
    const [caught, falseAlarms] = [0.9 * 100, 0.01 * (100_000 - 100)];
    expect(answer('classical-ml/06', 'rare-fraud')).toContain(`${caught} frauds among ${(caught + falseAlarms).toLocaleString('en-US')} flags`);
    expect(Math.round((caught + falseAlarms) / caught)).toBe(12);
  });
});

describe('Classical ML 07', () => {
  it('folds and fits', () => {
    const right = sum([138, 141, 135, 144]);
    expect(answer('classical-ml/07', 'four-folds')).toBe(`${right / 600}: ${right} of 600`);
    expect(answer('classical-ml/07', 'grid-fits')).toBe(String(4 * 5 * 5 + 1));
    expect(answer('classical-ml/07', 'nested-fits')).toBe(String(5 * (6 * 5 + 1)));
    expect((1 / 114) * 100).toBeCloseTo(0.9, 1);
  });
});

describe('Classical ML 08', () => {
  it('splits', () => {
    const x = (4 / 40) * gini(1) + (36 / 40) * gini(16 / 36);
    const y = (gini(15 / 20) + gini(5 / 20)) / 2;
    expect(answer('classical-ml/08', 'split-x-or-y')).toBe(`Y: weighted Gini ${y.toFixed(3)}, against ${x.toFixed(3)} for X`);
    expect(answer('classical-ml/08', 'everyone-stayed')).toBe(String(gini(1)));
    expect(answer('classical-ml/08', 'two-year-customer')).toContain(`${Math.round((110 / 546) * 100)}%`);
  });
});

describe('Classical ML 09', () => {
  it('forests and boosting', () => {
    expect(answer('classical-ml/09', 'bootstrap-thousand')).toBe(`About ${Math.round(1000 * (1 - (1 - 1 / 1000) ** 1000))}`);
    const spread = Math.sqrt(0.25 * 0.2 ** 2 + (0.75 * 0.2 ** 2) / 400);
    expect(answer('classical-ml/09', 'four-hundred-trees')).toBe(`About ${spread.toFixed(2)}`);
    expect(mean([1000, 1200, 1700])).toBe(1300);
    expect(answer('classical-ml/09', 'one-round')).toBe(money(1300 + 0.1 * 400));
    expect(answer('classical-ml/09', 'shuffled-columns')).toContain(`costs ${(0.85 - 0.79).toFixed(2)} AUC`);
  });
});

describe('Classical ML 10', () => {
  it('scaling and filling', () => {
    const toE = Math.hypot((48 - 40) / 20, 0);
    const toF = Math.hypot((41 - 40) / 20, 2);
    expect(answer('classical-ml/10', 'closer-to-d')).toBe(`E: ${toE.toFixed(2)}, against ${toF.toFixed(2)} for F`);
    expect(answer('classical-ml/10', 'blank-rows')).toBe(`${[1, 4, 6, 9, 60][2]}, with a flag of 1`);
    expect(answer('classical-ml/10', 'tonight-95')).toBe(((95 - 65) / 30).toFixed(1));
  });
});

describe('Classical ML 11', () => {
  it('twins across a split', () => {
    expect(answer('classical-ml/11', 'saved-twice')).toBe(String(400 * 2 * 0.75 * 0.25));
  });
});

describe('Classical ML 12', () => {
  it('k-means by hand', () => {
    const bills = [5, 9, 13, 40, 44, 48];
    let centres = [5, 9];
    for (let round = 0; round < 10; round += 1) {
      const low = bills.filter((bill) => Math.abs(bill - centres[0]) <= Math.abs(bill - centres[1]));
      centres = [mean(low), mean(bills.filter((bill) => !low.includes(bill)))];
    }
    expect(answer('classical-ml/12', 'six-bills')).toBe(`$${centres[0]} and $${centres[1]}`);
  });
  it('a principal component with no correlation', () => {
    expect(answer('classical-ml/12', 'no-correlation')).toBe(`${((1 + 0) / 2) * 100}%`);
  });
});

describe('Classical ML 13', () => {
  it('standard errors and costs', () => {
    const error = 0.02 / Math.sqrt(5);
    expect(0.851 - 0.832).toBeGreaterThan(error);
    expect(answer('classical-ml/13', 'one-standard-error')).toContain(error.toFixed(3));
    expect(answer('classical-ml/13', 'thirty-dollar-offer')).toContain((30 / 230).toFixed(2));
    expect(answer('classical-ml/13', 'half-the-offers')).toContain(money((208 - 106) * 20 + (502 - 106) * 200));
    expect(106 / 208).toBeGreaterThan(0.5);
  });
});
