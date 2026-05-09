export type Point = readonly [x: number, y: number];

export interface Axis {
  domain: readonly [number, number];
  ticks: readonly number[];
  label: string;
  format?: (value: number) => string;
  log?: boolean;
}

export interface Series {
  kind: 'line' | 'dots' | 'rings';
  points: readonly Point[];
  color: string;
  dashed?: boolean;
  size?: number;
}

export interface Plot {
  x: Axis;
  y: Axis;
  series: readonly Series[];
}

const colors = {
  ink: '#10264a',
  grid: '#e9eef4',
  axis: '#8f9db1',
};

function scale(axis: Axis, start: number, end: number) {
  const transform = axis.log ? Math.log10 : (value: number) => value;
  const min = transform(axis.domain[0]);
  const max = transform(axis.domain[1]);
  return (value: number) => start + ((transform(value) - min) / (max - min)) * (end - start);
}

function stroke(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

export function drawPlot(canvas: HTMLCanvasElement, plot: Plot, width: number, height: number) {
  const ratio = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const context = canvas.getContext('2d');
  if (!context) return;

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.font = "600 14px Overpass, system-ui, sans-serif";
  context.fillStyle = colors.ink;
  const yTickLabel = plot.y.format ?? String;
  const xTickLabel = plot.x.format ?? String;
  const left = Math.ceil(Math.max(0, ...plot.y.ticks.map((tick) => context.measureText(yTickLabel(tick)).width))) + 12;
  const right = width - 18;
  const top = 28;
  const bottom = height - 47;
  const x = scale(plot.x, left, right);
  const y = scale(plot.y, bottom, top);

  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillText(plot.y.label, left, 16);

  context.textAlign = 'right';
  context.textBaseline = 'middle';
  context.strokeStyle = colors.grid;
  for (const tick of plot.y.ticks) {
    stroke(context, left, y(tick), right, y(tick));
    context.fillText(yTickLabel(tick), left - 7, y(tick));
  }

  context.textAlign = 'center';
  context.textBaseline = 'top';
  for (const tick of plot.x.ticks) {
    stroke(context, x(tick), top, x(tick), bottom);
    context.fillText(xTickLabel(tick), x(tick), bottom + 8);
  }
  context.fillText(plot.x.label, (left + right) / 2, height - 17);

  context.strokeStyle = colors.axis;
  stroke(context, left, top, left, bottom);
  stroke(context, left, bottom, right, bottom);

  context.save();
  context.beginPath();
  context.rect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  context.clip();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const series of plot.series) {
    context.strokeStyle = series.color;
    context.fillStyle = series.color;
    if (series.kind === 'line') {
      context.lineWidth = series.size ?? 2;
      context.setLineDash(series.dashed ? [5, 4] : []);
      context.beginPath();
      series.points.forEach(([px, py], index) => {
        if (index === 0) context.moveTo(x(px), y(py));
        else context.lineTo(x(px), y(py));
      });
      context.stroke();
    } else {
      context.setLineDash([]);
      context.lineWidth = 1.8;
      for (const [px, py] of series.points) {
        context.beginPath();
        context.arc(x(px), y(py), series.size ?? 4, 0, Math.PI * 2);
        if (series.kind === 'rings') {
          context.fillStyle = '#fff';
          context.fill();
          context.stroke();
        } else {
          context.fill();
        }
      }
    }
  }
  context.restore();
}
