import polynomialData from './polynomialData.json';
import type { Axis, Plot, Point, Series } from './plot';

export const ink = {
  blue: '#1565c0',
  orange: '#b84a00',
  purple: '#62529a',
  gray: '#5a6b85',
  black: '#10264a',
};

export const flats = [
  { name: 'A', area: 40, bedrooms: 1, rent: 1350 },
  { name: 'B', area: 50, bedrooms: 1, rent: 1400 },
  { name: 'C', area: 60, bedrooms: 2, rent: 1700 },
  { name: 'D', area: 80, bedrooms: 2, rent: 2200 },
  { name: 'E', area: 100, bedrooms: 3, rent: 2450 },
] as const;

const flatPoints = flats.map(({ area, rent }): Point => [area, rent]);
const observed: Series = { kind: 'dots', points: flatPoints, color: ink.black };
const areaAxis: Axis = { domain: [35, 105], ticks: [40, 60, 80, 100], label: 'Floor area (m²)' };
const rentAxis: Axis = {
  domain: [1000, 2800], ticks: [1000, 1400, 1800, 2200, 2600], label: 'Monthly rent ($)',
  format: (value) => value.toLocaleString('en-US'),
};

function line(points: Point[], color: string, dashed = false): Series {
  return { kind: 'line', points, color, dashed };
}

function fittedLine(slope: number, intercept: number): Series {
  return line(areaAxis.domain.map((area) => [area, slope * area + intercept]), ink.blue);
}

export function modelFor(slope: number, intercept: number) {
  const rows = flats.map((flat) => {
    const estimate = slope * flat.area + intercept;
    return { ...flat, estimate, residual: flat.rent - estimate };
  });
  const mse = rows.reduce((sum, { residual }) => sum + residual ** 2, 0) / rows.length;
  return { rows, mse };
}

const meanPoint: Point = [66, 1820];
const meanMarker: Series = { kind: 'rings', points: [meanPoint], color: ink.orange, size: 5 };

export function regressionPlot(slope: number, intercept: number, revealMean: boolean): Plot {
  const residuals = modelFor(slope, intercept).rows.map(({ area, rent, estimate }) =>
    line([[area, rent], [area, estimate]], ink.orange),
  );
  const min = Math.min(1000, 500 * Math.floor((slope * areaAxis.domain[0] + intercept) / 500));
  const max = Math.max(3000, 500 * Math.ceil((slope * areaAxis.domain[1] + intercept) / 500));
  const spacing = max - min > 3000 ? 1000 : 500;
  const firstTick = spacing * Math.ceil(min / spacing);
  const ticks = Array.from({ length: 1 + Math.floor((max - firstTick) / spacing) }, (_, i) => firstTick + i * spacing);
  return {
    x: areaAxis,
    y: { ...rentAxis, domain: [min, max], ticks },
    series: [fittedLine(slope, intercept), ...residuals, observed, ...(revealMean ? [meanMarker] : [])],
  };
}

function interpolatedRent(area: number) {
  return flats.reduce((total, flat) => {
    const weight = flats.reduce((product, other) => flat === other ? product :
      product * (area - other.area) / (flat.area - other.area), 1);
    return total + flat.rent * weight;
  }, 0);
}

export const comparisonPlot: Plot = {
  x: areaAxis,
  y: rentAxis,
  series: [
    fittedLine(20, 500),
    line(Array.from({ length: 61 }, (_, i): Point => [40 + i, interpolatedRent(40 + i)]), ink.orange, true),
    observed,
    { kind: 'rings', points: [[45, 1500], [70, 1850], [90, 2350]], color: ink.black, size: 5 },
  ],
};

export const meanPlot: Plot = {
  x: areaAxis,
  y: rentAxis,
  series: [
    fittedLine(20, 500),
    line([meanPoint, [100, 1820], [100, 2450]], ink.orange, true),
    observed,
    meanMarker,
  ],
};

function gradientRun(rate: number, rescale: boolean): Point[] {
  const center = rescale ? 66 : 0;
  const spread = rescale ? Math.sqrt(2320 / flats.length) : 1;
  const x = flats.map(({ area }) => (area - center) / spread);
  let slope = 25 * spread;
  let intercept = 25 * center + 200;
  const points: Point[] = [];
  for (let step = 0; step <= 20; step += 1) {
    const residuals = flats.map(({ rent }, index) => rent - (slope * x[index] + intercept));
    const mse = residuals.reduce((sum, residual) => sum + residual ** 2, 0) / flats.length;
    points.push([step, mse]);
    slope += 2 * rate * residuals.reduce((sum, residual, index) => sum + x[index] * residual, 0) / flats.length;
    intercept += 2 * rate * residuals.reduce((sum, residual) => sum + residual, 0) / flats.length;
  }
  return points;
}

export const gradientPlot: Plot = {
  x: { domain: [0, 20], ticks: [0, 5, 10, 15, 20], label: 'Gradient steps' },
  y: {
    domain: [4000, 1e6], ticks: [5000, 1e4, 1e5, 1e6], label: 'MSE ($², log scale)', log: true,
    format: (value) => value === 1e6 ? '1M' : `${value / 1000}k`,
  },
  series: [
    line(gradientRun(0.0001, false), ink.purple, true),
    line(gradientRun(0.001, false), ink.orange),
    line(gradientRun(0.2, true), ink.blue),
  ],
};

const coords = (values: number[][]): Point[] => values.map(([x, y]) => [x, y]);

export const polynomialPlot: Plot = {
  x: { domain: [-0.025, 1.025], ticks: [0, 0.25, 0.5, 0.75, 1], label: 'x' },
  y: { domain: [-1.7, 1.7], ticks: [-1.5, -0.75, 0, 0.75, 1.5], label: 'Value' },
  series: [
    line(coords(polynomialData.wave), ink.gray, true),
    line(coords(polynomialData.degree3), ink.blue),
    line(coords(polynomialData.degree11), ink.orange),
    { kind: 'dots', points: coords(polynomialData.training), color: ink.black },
  ],
};

const variance = polynomialData.variance;
export const variancePlot: Plot = {
  x: { domain: [-0.2, 2.2], ticks: [0, 0.5, 1, 1.5, 2], label: 'Predicted value at x = 0.25' },
  y: {
    domain: [0.5, 3.5], ticks: [1, 2, 3], label: 'Fitted model',
    format: (value) => `Deg. ${variance[value - 1].degree}`,
  },
  series: [
    line([[1, 0.5], [1, 3.5]], ink.orange, true),
    ...variance.flatMap(({ samples, mean }, index): Series[] => {
      const row = index + 1;
      const points = samples.map((value, i): Point => [value, row + (((i * 37) % 29) - 14) * 0.012]);
      return [
        { kind: 'dots', points, color: '#1565c0cc', size: 2.7 },
        { kind: 'line', points: [[mean, row - 0.25], [mean, row + 0.25]], color: ink.black, size: 2.5 },
      ];
    }),
  ],
};
