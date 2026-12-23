import { describe, expect, it } from 'vitest';
import { labelBox, ticks } from '../src/components/progress-chart';
import { formatDayMonth } from '../src/model/dates';
import { chartUnit, chartValue, dayNumber, dayToDate, formatAxis, formatValue, rangeStart, setsSummary } from '../src/model/history';
import { exerciseTimeline } from '../src/model/records';
import type { Execution, Workout } from '../src/model/workout';

let n = 0;
const strength = (exerciseId: string, sets: [number, number][], bodyweight = false): Execution => ({
  id: `e${++n}`,
  exerciseId,
  kind: 'strength',
  sets: sets.map(([weightKg, reps]) => ({ weightKg, reps, bodyweight })),
});
const workout = (date: string, executions: Execution[]): Workout => ({
  id: `w${++n}`,
  date,
  executions,
  exerciseIds: [...new Set(executions.map((e) => e.exerciseId))],
  createdAt: 0,
  updatedAt: 0,
  deviceId: 'd',
});

describe('exercise timeline', () => {
  const ws = [
    workout('2026-12-10', [strength('bench', [[60, 8], [65, 6]])]),
    workout('2026-12-01', [strength('bench', [[60, 8]]), strength('squat', [[100, 5]])]),
    workout('2026-12-05', [strength('squat', [[100, 5]])]),
    workout('2026-12-15', [strength('bench', [[62.5, 8]])]),
  ];
  const t = exerciseTimeline('bench', ws);

  it('lists only the exercise, oldest first', () => {
    expect(t.map((e) => e.workout.date)).toEqual(['2026-12-01', '2026-12-10', '2026-12-15']);
  });

  it('marks where PRs were earned', () => {
    expect(t.map((e) => [e.setPR, e.totalPR])).toEqual([
      [true, true], // first time
      [true, true], // 65 kg, 870 kg
      [false, false], // 62.5 < 65, 500 < 870
    ]);
  });

  it('plots kg for weighted, reps for pure bodyweight', () => {
    expect(chartUnit('strength', t, 'best')).toBe('kg');
    expect(t.map((e) => chartValue(e, 'best', 'kg'))).toEqual([60, 65, 62.5]);
    expect(t.map((e) => chartValue(e, 'total', 'kg'))).toEqual([480, 870, 500]);

    const pull = exerciseTimeline('pull', [workout('2026-12-01', [strength('pull', [[0, 8], [0, 6]], true)])]);
    expect(chartUnit('strength', pull, 'best')).toBe('reps');
    expect(chartValue(pull[0], 'best', 'reps')).toBe(8);
    expect(chartValue(pull[0], 'total', 'reps')).toBe(14);
  });
});

describe('chart axis', () => {
  it('always covers the lowest and highest value with 2-5 ticks', () => {
    for (const [lo, hi] of [[1000, 1890], [50, 70], [0, 12], [5000, 5200], [60, 60], [990, 2010], [947.5, 1890]]) {
      const t = ticks(lo, hi);
      expect(t[0], `${lo}-${hi}`).toBeLessThanOrEqual(lo);
      expect(t[t.length - 1], `${lo}-${hi}`).toBeGreaterThanOrEqual(hi);
      expect(t.length, `${lo}-${hi}`).toBeGreaterThanOrEqual(2);
      expect(t.length, `${lo}-${hi}`).toBeLessThanOrEqual(5);
    }
  });

  it('uses the range well (no axis from 0 for 950-1890)', () => {
    expect(ticks(947.5, 1890)).toEqual([500, 1000, 1500, 2000]);
    expect(ticks(50, 70)).toEqual([50, 55, 60, 65, 70]);
  });
});

describe('chart label', () => {
  const W = 360;
  it('sits above the point, centered', () => {
    const b = labelBox(180, 120, ['70 KG × 6', '21 DEC'], false);
    expect(b.y + b.h).toBeLessThanOrEqual(120 - 10);
    expect(b.x + b.w / 2).toBe(180);
  });

  it('leaves room for a PR icon above the point', () => {
    const b = labelBox(180, 120, ['70 KG × 6', '21 DEC'], true);
    expect(b.y + b.h).toBeLessThanOrEqual(120 - 26);
  });

  it('goes below the point near the top edge', () => {
    expect(labelBox(180, 20, ['70 KG × 6', '21 DEC'], true).y).toBeGreaterThan(20);
  });

  it('has a pointer from the box towards the point', () => {
    const tipX = (d: string) => Number(d.match(/L([\d.]+) /)![1]);
    const above = labelBox(180, 120, ['70 KG × 6', '21 DEC'], false);
    expect(tipX(above.pointer)).toBe(180);
    expect(above.pointer).toContain(`L180 115`); // tip just above the dot
    const below = labelBox(355, 20, ['70 KG × 6', '21 DEC'], false);
    expect(below.below).toBe(true);
    expect(tipX(below.pointer)).toBe(355); // also when the box is shifted inward at the edge
  });

  it('never leaves the chart at the left or right edge', () => {
    for (const px of [0, 5, 355, 360]) {
      const b = labelBox(px, 120, ['1,890 KG', '17 DEC'], false);
      expect(b.x).toBeGreaterThanOrEqual(2);
      expect(b.x + b.w).toBeLessThanOrEqual(W - 2);
    }
  });
});

describe('history helpers', () => {
  it('summarizes sets', () => {
    expect(setsSummary(strength('x', [[60, 8], [62.5, 6]]))).toBe('60×8  62.5×6');
    expect(setsSummary(strength('x', [[0, 12], [10, 8], [-20, 5]], true))).toBe('BW×12  +10×8  -20×5');
    expect(setsSummary({ id: 'c', exerciseId: 'run', kind: 'cardio', sets: [{ distanceM: 5200, durationS: 1710 }] })).toBe('5.2 KM 28:30');
    expect(setsSummary({ id: 't', exerciseId: 'plank', kind: 'timed', sets: [{ durationS: 90 }, { durationS: 60 }] })).toBe('1:30  1:00');
  });

  it('formats axis values', () => {
    expect(formatValue(62.5, 'kg')).toBe('62.5 KG');
    expect(formatValue(2340, 'kg')).toBe('2,340 KG');
    expect(formatValue(12, 'reps')).toBe('12 REPS');
    expect(formatValue(5200, 'km')).toBe('5.2 KM');
    expect(formatValue(90, 'time')).toBe('1:30');
    expect(formatAxis(1500, 'kg')).toBe('1,500');
    expect(formatAxis(62.5, 'kg')).toBe('62.5');
  });

  it('computes range starts', () => {
    expect(rangeStart('4W', '2026-12-22')).toBe('2026-11-24');
    expect(rangeStart('3M', '2026-12-22')).toBe('2026-09-22');
    expect(rangeStart('1Y', '2026-12-22')).toBe('2025-12-22');
    expect(rangeStart('ALL', '2026-12-22')).toBeNull();
  });

  it('counts days for the x-axis', () => {
    expect(dayNumber('2026-12-22') - dayNumber('2026-12-01')).toBe(21);
    expect(dayToDate(dayNumber('2026-03-01'))).toBe('2026-03-01');
    expect(formatDayMonth('2026-12-14')).toBe('14 DEC');
  });
});
