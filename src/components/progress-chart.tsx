// Single-series line chart over real dates (8-bit style, plain SVG).
// One y-axis, thin line, square points, PR icons above the points where they were earned.
// Tap/drag anywhere picks the nearest point; it gets a label with value and date.
// The selection is controlled by the parent, so it can highlight the matching session.
import { useRef } from 'preact/hooks';
import { formatDate, formatDayMonth } from '../model/dates';
import { dayToDate } from '../model/history';
import { CROWN_PIXELS, PixelPaths, TROPHY_PIXELS } from './icons';

export interface ChartPoint {
  /** Stable key (execution ID), to link the point with its session. */
  key: string;
  /** Day number (x position). */
  x: number;
  y: number;
  date: string;
  pr: boolean;
  /** Label text for this point, e.g. "80 KG × 5". */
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
  /** Index of the selected point. */
  selected: number;
  onSelect: (index: number) => void;
}

const W = 360;
const H = 180;
const M = { top: 30, right: 14, bottom: 26, left: 44 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;

const MAX_STEPS = 4;

/**
 * "Nice" ticks (steps of 1, 2, 2.5, 5 × 10ⁿ) that always cover [lo, hi] with at most
 * MAX_STEPS steps, using the smallest step that fits: the line fills the chart height.
 */
export function ticks(lo: number, hi: number): number[] {
  const span = hi - lo || Math.abs(hi) || 1;
  let mag = 10 ** Math.floor(Math.log10(span / MAX_STEPS));
  for (;;) {
    for (const f of [1, 2, 2.5, 5]) {
      const step = f * mag;
      const first = Math.floor(lo / step);
      const last = Math.max(Math.ceil(hi / step), first + 1);
      if (last - first <= MAX_STEPS) return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
    }
    mag *= 10;
  }
}

/** Font is monospace: every character is as wide as the font size. */
const LABEL_FONT = 8;
const LABEL_LINE = 11;
const LABEL_PAD = 5;

/**
 * Where the label box of a point goes: above the point (and above a PR icon), or below it
 * near the top edge; shifted sideways so it never leaves the chart.
 */
export function labelBox(px: number, py: number, lines: string[], hasIcon: boolean) {
  const w = Math.max(...lines.map((l) => l.length)) * LABEL_FONT + 2 * LABEL_PAD;
  const h = lines.length * LABEL_LINE + 2 * LABEL_PAD - 3;
  const gapAbove = hasIcon ? 26 : 10;
  let y = py - gapAbove - h;
  const below = y < 2; // no room above: below the point
  if (below) y = py + 10;
  const x = Math.min(Math.max(px - w / 2, 2), W - 2 - w);
  return { x, y, w, h, below, pointer: pointerPath(px, py, x, y, w, h, below) };
}

const POINTER_HALF = 4;

/**
 * Small triangle from the label box towards the point. Its base sits on the box edge (kept
 * away from the box corners), the tip stops 5 px before the point's center (outside the dot).
 */
function pointerPath(px: number, py: number, x: number, y: number, w: number, h: number, below: boolean): string {
  const bx = Math.min(Math.max(px, x + POINTER_HALF + 3), x + w - POINTER_HALF - 3);
  const edge = below ? y : y + h;
  const tipY = below ? py + 5 : py - 5;
  // With a PR icon above the point the tip would cross it: then it is only a short notch.
  const tip = Math.abs(tipY - edge) > 8 ? edge + (below ? -6 : 6) : tipY;
  return `M${bx - POINTER_HALF} ${edge} L${px} ${tip} L${bx + POINTER_HALF} ${edge} Z`;
}

export function ProgressChart({ points, xMin, xMax, formatY, unitLabel, icon, title, selected, onSelect }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  if (points.length === 0) return <p class="empty chart-empty">NO DATA IN THIS RANGE</p>;

  const ys = points.map((p) => p.y);
  const yTicks = ticks(Math.min(...ys), Math.max(...ys));
  const yLo = yTicks[0];
  const yHi = yTicks[yTicks.length - 1];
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
    onSelect(best);
  };

  const pixels = icon === 'trophy' ? TROPHY_PIXELS : CROWN_PIXELS;
  const selIndex = Math.min(Math.max(selected, 0), points.length - 1);
  const sel = points[selIndex];
  const labelLines = [sel.label, formatDayMonth(sel.date)];
  const box = labelBox(sx(sel.x), sy(sel.y), labelLines, sel.pr);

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
          if (e.key === 'ArrowLeft') onSelect(Math.max(0, selected - 1));
          if (e.key === 'ArrowRight') onSelect(Math.min(points.length - 1, selected + 1));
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
          <g key={p.key}>
            <rect
              class={i === selIndex ? 'chart-point selected' : 'chart-point'}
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

        {/* Label of the selected point (drawn last, so it is on top) */}
        <g class="chart-tag">
          <path class="chart-tag-pointer" d={box.pointer} shape-rendering="auto" />
          <rect x={box.x} y={box.y} width={box.w} height={box.h} />
          {/* Covers the box border where the pointer joins, so box and pointer read as one shape. */}
          <path class="chart-tag-joint" d={box.pointer} shape-rendering="auto" />
          {labelLines.map((line, i) => (
            <text key={i} x={box.x + box.w / 2} y={box.y + LABEL_PAD + LABEL_FONT + i * LABEL_LINE - 1} text-anchor="middle">
              {line}
            </text>
          ))}
        </g>
      </svg>
      <figcaption class="visually-hidden" aria-live="polite">
        {formatDate(sel.date)}: {sel.label}
      </figcaption>
    </figure>
  );
}
