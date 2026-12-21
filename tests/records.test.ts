import { describe, expect, it } from 'vitest';
import {
  allRecords,
  bestSetIndex,
  compareScores,
  formatBestSet,
  formatBestTotal,
  totalScore,
  workoutPRs,
} from '../src/model/records';
import type { Execution, Workout } from '../src/model/workout';

let n = 0;
const strength = (exerciseId: string, sets: [number, number][], bodyweight = false): Execution => ({
  id: `e${++n}`,
  exerciseId,
  kind: 'strength',
  sets: sets.map(([weightKg, reps]) => ({ weightKg, reps, bodyweight })),
});
const workout = (date: string, executions: Execution[], createdAt = 0): Workout => ({
  id: `w${++n}`,
  date,
  executions,
  exerciseIds: [...new Set(executions.map((e) => e.exerciseId))],
  createdAt,
  updatedAt: 0,
  deviceId: 'd',
});

describe('scores', () => {
  it('compares value by value', () => {
    expect(compareScores([100, 5], [100, 3])).toBeGreaterThan(0);
    expect(compareScores([90, 12], [100, 1])).toBeLessThan(0);
    expect(compareScores([100, 5], [100, 5])).toBe(0);
  });

  it('volume = sum of weight × reps (not weight × reps × sets)', () => {
    expect(totalScore(strength('x', [[60, 8], [65, 6], [70, 4]]))).toEqual([1150, 18]);
  });

  it('ignores sets with 0 reps', () => {
    expect(totalScore(strength('x', [[100, 0]]))).toBeNull();
    expect(bestSetIndex(strength('x', [[100, 0], [60, 5]]))).toBe(1);
  });

  it('picks the first of equal best sets', () => {
    expect(bestSetIndex(strength('x', [[60, 5], [70, 5], [70, 5]]))).toBe(1);
  });
});

describe('PRs in a workout', () => {
  it('counts the first time as PR', () => {
    const w = workout('2026-12-01', [strength('bench', [[60, 8]])]);
    const { prs } = workoutPRs(w, []);
    expect(prs.get(w.executions[0].id)).toEqual({ setIndex: 0, total: true });
  });

  it('needs to beat the earlier best — ties do not count (copied workouts give no PR)', () => {
    const old = workout('2026-12-01', [strength('bench', [[60, 8], [60, 8]])]);
    const copy = workout('2026-12-05', [strength('bench', [[60, 8], [60, 8]])]);
    expect(workoutPRs(copy, [old]).prs.get(copy.executions[0].id)).toEqual({ setIndex: -1, total: false });
  });

  it('awards 🏆 for more weight, or same weight with more reps', () => {
    const old = workout('2026-12-01', [strength('bench', [[80, 3]])]);
    const heavier = workout('2026-12-05', [strength('bench', [[60, 10], [82.5, 1]])]);
    expect(workoutPRs(heavier, [old]).prs.get(heavier.executions[0].id)?.setIndex).toBe(1);
    const moreReps = workout('2026-12-05', [strength('bench', [[80, 5]])]);
    expect(workoutPRs(moreReps, [old]).prs.get(moreReps.executions[0].id)?.setIndex).toBe(0);
  });

  it('awards 👑 for an extra set even without a heavier set', () => {
    const old = workout('2026-12-01', [strength('bench', [[60, 8], [60, 8]])]);
    const more = workout('2026-12-05', [strength('bench', [[60, 8], [60, 8], [60, 8]])]);
    expect(workoutPRs(more, [old]).prs.get(more.executions[0].id)).toEqual({ setIndex: -1, total: true });
  });

  it('ranks pure bodyweight by reps (set) and total reps (crown)', () => {
    const old = workout('2026-12-01', [strength('pull-up', [[0, 8], [0, 8]], true)]);
    const better = workout('2026-12-05', [strength('pull-up', [[0, 9], [0, 6], [0, 6]], true)]);
    expect(workoutPRs(better, [old]).prs.get(better.executions[0].id)).toEqual({ setIndex: 0, total: true });
  });

  it('ranks added weight above reps for bodyweight', () => {
    const old = workout('2026-12-01', [strength('pull-up', [[0, 15]], true)]);
    const weighted = workout('2026-12-05', [strength('pull-up', [[5, 3]], true)]);
    expect(workoutPRs(weighted, [old]).prs.get(weighted.executions[0].id)?.setIndex).toBe(0);
  });

  it('only compares with EARLIER workouts (by date, then creation time)', () => {
    const later = workout('2026-12-10', [strength('bench', [[100, 1]])]);
    const w = workout('2026-12-05', [strength('bench', [[80, 1]])]);
    expect(workoutPRs(w, [later]).prs.get(w.executions[0].id)?.setIndex).toBe(0);
    const sameDayEarlier = workout('2026-12-05', [strength('bench', [[90, 1]])], -1);
    expect(workoutPRs(w, [sameDayEarlier]).prs.get(w.executions[0].id)?.setIndex).toBe(-1);
  });

  it('compares a second execution of the same exercise with the first', () => {
    const w = workout('2026-12-01', [strength('bench', [[60, 5]]), strength('bench', [[50, 5]])]);
    const { prs } = workoutPRs(w, []);
    expect(prs.get(w.executions[1].id)).toEqual({ setIndex: -1, total: false });
  });

  it('handles cardio and timed', () => {
    const run = (distanceM: number, durationS: number): Execution => ({ id: `e${++n}`, exerciseId: 'run', kind: 'cardio', sets: [{ distanceM, durationS }] });
    const old = workout('2026-12-01', [run(5000, 1500)]);
    const longer = workout('2026-12-05', [run(5200, 1700)]);
    expect(workoutPRs(longer, [old]).prs.get(longer.executions[0].id)).toEqual({ setIndex: 0, total: true });

    const hold = (s: number): Execution => ({ id: `e${++n}`, exerciseId: 'plank', kind: 'timed', sets: [{ durationS: s }] });
    const p1 = workout('2026-12-01', [hold(60)]);
    const p2 = workout('2026-12-05', [hold(45)]);
    expect(workoutPRs(p2, [p1]).prs.get(p2.executions[0].id)).toEqual({ setIndex: -1, total: false });
  });

  it('provides the records before the workout as target', () => {
    const old = workout('2026-12-01', [strength('bench', [[80, 5], [70, 8]])]);
    const w = workout('2026-12-05', [strength('bench', [[60, 5]])]);
    const target = workoutPRs(w, [old]).before.get('bench')!;
    expect(formatBestSet(target.bestSet!, false)).toBe('80 KG × 5');
    expect(formatBestTotal(target.bestTotal!)).toBe('960 KG');
  });
});

describe('formatting', () => {
  it('formats records', () => {
    const r = allRecords([
      workout('2026-12-01', [strength('bench', [[100, 10], [100, 10], [100, 5]])]),
      workout('2026-12-01', [strength('pull-up', [[0, 12], [0, 10]], true)]),
      workout('2026-12-01', [strength('dip', [[10, 8]], true)]),
    ]);
    expect(formatBestTotal(r.get('bench')!.bestTotal!)).toBe('2,500 KG');
    expect(formatBestSet(r.get('pull-up')!.bestSet!, true)).toBe('BW × 12');
    expect(formatBestTotal(r.get('pull-up')!.bestTotal!)).toBe('22 REPS');
    expect(formatBestSet(r.get('dip')!.bestSet!, true)).toBe('BW+10 × 8');
  });
});

describe('speed', () => {
  it('handles years of data quickly (2,000 workouts × 8 exercises × 4 sets)', () => {
    const ids = Array.from({ length: 40 }, (_, i) => `ex${i}`);
    const workouts = Array.from({ length: 2000 }, (_, d) =>
      workout(
        new Date(2020, 0, 1 + d).toISOString().slice(0, 10),
        Array.from({ length: 8 }, (_, k) =>
          strength(ids[(d + k) % ids.length], Array.from({ length: 4 }, (_, s) => [40 + ((d * 7 + s) % 60), 5 + (s % 5)] as [number, number])),
        ),
      ),
    );
    const t = performance.now();
    const records = allRecords(workouts);
    workoutPRs(workouts[1999], workouts);
    const ms = performance.now() - t;
    expect(records.size).toBe(40);
    expect(ms).toBeLessThan(500); // typically ~20 ms; generous for slow CI machines
  });
});

