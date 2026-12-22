// Turning an exercise timeline into chart values and readable text.
import { formatDistanceKm, formatDuration, formatWeight } from './steps';
import type { Score, TimelineEntry } from './records';
import type { CardioSet, Execution, StrengthSet, TimedSet } from './workout';

export type Metric = 'best' | 'total';
export type Unit = 'kg' | 'reps' | 'km' | 'time';

/**
 * One unit per exercise and metric, so the chart has a single y-axis.
 * Scores are [main, tie-breaker]; if the main value is always 0 (pure bodyweight,
 * cardio without distance), the chart uses the second value.
 */
export function chartUnit(kind: Execution['kind'], entries: TimelineEntry[], metric: Metric): Unit {
  const scores = entries.map((e) => (metric === 'best' ? e.bestSet : e.total)).filter((s): s is Score => !!s);
  const mainUsed = scores.some((s) => s[0] !== 0);
  if (kind === 'strength') return mainUsed ? 'kg' : 'reps';
  if (kind === 'cardio') return mainUsed ? 'km' : 'time';
  return 'time';
}

/** The number plotted for an entry (kg, reps, meters or seconds), or null if nothing was done. */
export function chartValue(entry: TimelineEntry, metric: Metric, unit: Unit): number | null {
  const score = metric === 'best' ? entry.bestSet : entry.total;
  if (!score) return null;
  const mainUnit = unit === 'kg' || unit === 'km' || (unit === 'time' && entry.execution.kind === 'timed');
  return mainUnit ? score[0] : score[1];
}

const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Axis tick text: number only, the unit is shown once above the axis. */
export function formatAxis(v: number, unit: Unit): string {
  if (unit === 'kg') return v >= 1000 ? thousands(v) : formatWeight(Math.round(v * 2) / 2);
  if (unit === 'reps') return String(Math.round(v));
  if (unit === 'km') return formatDistanceKm(v);
  return formatDuration(Math.round(v));
}

export const UNIT_LABEL: Record<Unit, string> = { kg: 'KG', reps: 'REPS', km: 'KM', time: 'TIME' };

/** Axis / readout text for a plotted value. */
export function formatValue(v: number, unit: Unit): string {
  if (unit === 'kg') return `${v >= 1000 ? thousands(v) : formatWeight(Math.round(v * 2) / 2)} KG`;
  if (unit === 'reps') return `${Math.round(v)} REPS`;
  if (unit === 'km') return `${formatDistanceKm(v)} KM`;
  return formatDuration(Math.round(v));
}

/** "60×8  62.5×6" · "BW×12  +10×8" · "5.2 KM 28:30" · "1:30  1:00" */
export function setsSummary(e: Execution): string {
  if (e.kind === 'strength') {
    return e.sets
      .map((s: StrengthSet) => {
        const w = s.bodyweight ? (s.weightKg === 0 ? 'BW' : `${s.weightKg > 0 ? '+' : ''}${formatWeight(s.weightKg)}`) : formatWeight(s.weightKg);
        return `${w}×${s.reps}`;
      })
      .join('  ');
  }
  if (e.kind === 'cardio') {
    return e.sets
      .map((s: CardioSet) => [s.distanceM > 0 ? `${formatDistanceKm(s.distanceM)} KM` : '', s.durationS > 0 ? formatDuration(s.durationS) : ''].filter(Boolean).join(' '))
      .join('  ');
  }
  return e.sets.map((s: TimedSet) => formatDuration(s.durationS)).join('  ');
}

export const RANGES = ['4W', '3M', '1Y', 'ALL'] as const;
export type Range = (typeof RANGES)[number];

/** First date (YYYY-MM-DD) included in a range, or null for ALL. */
export function rangeStart(range: Range, today: string): string | null {
  if (range === 'ALL') return null;
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (range === '4W') date.setDate(date.getDate() - 28);
  if (range === '3M') date.setMonth(date.getMonth() - 3);
  if (range === '1Y') date.setFullYear(date.getFullYear() - 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Days since 1970-01-01 for a local YYYY-MM-DD date (x-axis position). */
export function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Inverse of dayNumber: day number → YYYY-MM-DD. */
export function dayToDate(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}
