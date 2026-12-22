// Single-series line chart over real dates (8-bit style, plain SVG).
// One y-axis, thin line, square points, PR icons above the points where they were earned.
// Tap/drag anywhere picks the nearest point; the readout below shows it (latest point by default).
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatDate, formatDayMonth } from '../model/dates';
import { dayToDate } from '../model/history';
import { CROWN_PIXELS, PixelPaths, TROPHY_PIXELS } from './icons';

export interface ChartPoint {
  /** Day number (x position). */
  x: number;
  y: number;
  date: string;
  pr: boolean;
  /** Readout text for this point, e.g. "80 KG × 5". */
  label: string;
}

interface Props {
  points: ChartPoint[];
  /** Domain of the x-axis in day numbers (range start → today). */
  xMin: number;
  xMax: number;
  /** Axis tick text (number only). */
  formatY: (v: number) => string;
  /** Unit shown once above the y-axis, e.g. "KG". */
  unitLabel: string;
  icon: 'trophy' | 'crown';
  /** Accessible description, e.g. "Best set of Bench Press over the last 3 months". */
  title: string;
}

const W = 360;
const H = 210;
const M = { top: 30, right: 14, bottom: 26, left: 44 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;

/** 3 "nice" ticks (steps of 1, 2, 2.5, 5 × 10ⁿ) that always cover [lo, hi]. */
export function ticks(lo: number, hi: number): number[] {
  const span = hi - lo || Math.abs(hi) || 1;
  let mag = 10 ** Math.floor(Math.log10(span / 2));
  for (;;) {
    for (const f of [1, 2, 2.5, 5]) {
      const step = f * mag;
      const start = Math.floor(lo / step) * step;
      if (start + 2 * step >= hi) return [start, start + step, start + 2 * step];
    }
    mag *= 10;
  }
}

export function ProgressChart({ points, xMin, xMax, formatY, unitLabel, icon, title }: Props) {
  const [selected, setSelected] = useState(points.length - 1);
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => setSelected(points.length - 1), [points]);

  if (points.length === 0) return <p class="empty chart-empty">NO DATA IN THIS RANGE</p>;

  const ys = points.map((p) => p.y);
  const yTicks = ticks(Math.min(...ys), Math.max(...ys));
  const yLo = yTicks[0];
  const yHi = yTicks[2] === yLo ? yLo + 1 : yTicks[2];
  const xSpan = Math.max(1, xMax - xMin);
  const sx = (x: number) => M.left + (points.length === 1 && xMax === xMin ? PW / 2 : ((x - xMin) / xSpan) * PW);
  const sy = (y: number) => M.top + PH - ((y - yLo) / (yHi - yLo)) * PH;

  const pickAt = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vx = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(sx(p.x) - vx) < Math.abs(sx(points[best].x) - vx)) best = i;
    });
    setSelected(best);
  };

  const pixels = icon === 'trophy' ? TROPHY_PIXELS : CROWN_PIXELS;
  const sel = points[Math.min(selected, points.length - 1)];

  return (
    <figure class="chart">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={title}
        tabIndex={0}
        shape-rendering="crispEdges"
        onPointerDown={(e) => pickAt(e.clientX)}
        onPointerMove={(e) => e.buttons > 0 && pickAt(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setSelected((i) => Math.max(0, i - 1));
          if (e.key === 'ArrowRight') setSelected((i) => Math.min(points.length - 1, i + 1));
        }}
      >
        <text class="chart-label" x={M.left - 6} y={12} text-anchor="end">
          {unitLabel}
        </text>
        {/* Recessive grid + y labels */}
        {yTicks.map((t) => (
          <g key={t}>
            <line class="chart-grid" x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} />
            <text class="chart-label" x={M.left - 6} y={sy(t) + 3} text-anchor="end">
              {formatY(t)}
            </text>
          </g>
        ))}
        {/* x labels: range start and end */}
        <text class="chart-label" x={M.left} y={H - 6} text-anchor="start">
          {formatDayMonth(dayToDate(xMin))}
        </text>
        <text class="chart-label" x={W - M.right} y={H - 6} text-anchor="end">
          {formatDayMonth(dayToDate(xMax))}
        </text>

        {/* Crosshair on the selected point */}
        <line class="chart-cross" x1={sx(sel.x)} x2={sx(sel.x)} y1={M.top - 4} y2={M.top + PH} />

        <polyline class="chart-line" points={points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')} shape-rendering="auto" />

        {points.map((p, i) => (
          <g key={`${p.date}-${i}`}>
            <rect
              class={i === selected ? 'chart-point selected' : 'chart-point'}
              x={sx(p.x) - 4}
              y={sy(p.y) - 4}
              width={8}
              height={8}
            />
            {p.pr && (
              <svg x={sx(p.x) - 7} y={sy(p.y) - 22} width={14} height={14} viewBox="0 0 10 10">
                <PixelPaths pixels={pixels} />
              </svg>
            )}
          </g>
        ))}
      </svg>
      <figcaption class="chart-readout" aria-live="polite">
        <span>{formatDate(sel.date)}</span>
        <span class="chart-readout-value">{sel.label}</span>
      </figcaption>
    </figure>
  );
}
