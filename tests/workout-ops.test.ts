import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import type { StrengthSet, Workout } from '../src/model/workout';
import {
  addExecution,
  addSet,
  copyExecutions,
  defaultSet,
  moveExecution,
  previewText,
  removeExecution,
  removeSet,
  updateSet,
} from '../src/model/workout-ops';

const ex = (id: string) => BUILT_IN_EXERCISES.find((e) => e.id === id)!;

function emptyWorkout(): Workout {
  return { id: 'w1', date: '2026-12-21', executions: [], exerciseIds: [], createdAt: 1, updatedAt: 1, deviceId: 'd' };
}

describe('defaults', () => {
  it('uses the empty bar (20 kg) for barbell exercises', () => {
    expect(defaultSet(ex('bench-press'))).toEqual({ reps: 6, weightKg: 20, bodyweight: false });
  });

  it('starts bodyweight exercises as bodyweight with no added weight', () => {
    expect(defaultSet(ex('pull-up'))).toEqual({ reps: 6, weightKg: 0, bodyweight: true });
  });

  it('has cardio and timed defaults', () => {
    expect(defaultSet(ex('treadmill-run'))).toEqual({ distanceM: 0, durationS: 0 });
    expect(defaultSet(ex('plank'))).toEqual({ durationS: 30 });
  });
});

describe('editing a workout', () => {
  it('adds an exercise with one default set', () => {
    const w = addExecution(emptyWorkout(), ex('bench-press'));
    expect(w.executions).toHaveLength(1);
    expect(w.executions[0]).toMatchObject({ exerciseId: 'bench-press', kind: 'strength', sets: [{ reps: 6, weightKg: 20 }] });
  });

  it('prefills sets from the previous execution of the same exercise', () => {
    const previous = addExecution(emptyWorkout(), ex('bench-press')).executions[0];
    previous.sets = [
      { reps: 8, weightKg: 60, bodyweight: false },
      { reps: 6, weightKg: 62.5, bodyweight: false },
    ];
    const w = addExecution(emptyWorkout(), ex('bench-press'), previous);
    expect(w.executions[0].sets).toEqual(previous.sets);
    expect(w.executions[0].sets[0]).not.toBe(previous.sets[0]); // copied, not shared
  });

  it('adds a set that copies the last one', () => {
    let w = addExecution(emptyWorkout(), ex('bench-press'));
    const id = w.executions[0].id;
    w = updateSet<StrengthSet>(w, id, 0, { weightKg: 70 });
    w = addSet(w, id, ex('bench-press'));
    expect(w.executions[0].sets).toEqual([
      { reps: 6, weightKg: 70, bodyweight: false },
      { reps: 6, weightKg: 70, bodyweight: false },
    ]);
  });

  it('removes sets and executions', () => {
    let w = addExecution(emptyWorkout(), ex('bench-press'));
    const id = w.executions[0].id;
    w = addSet(w, id, ex('bench-press'));
    w = removeSet(w, id, 0);
    expect(w.executions[0].sets).toHaveLength(1);
    w = removeExecution(w, id);
    expect(w.executions).toHaveLength(0);
  });

  it('moves executions and ignores moves past the ends', () => {
    let w = addExecution(addExecution(emptyWorkout(), ex('bench-press')), ex('pull-up'));
    const [a, b] = w.executions.map((e) => e.id);
    w = moveExecution(w, b, -1);
    expect(w.executions.map((e) => e.id)).toEqual([b, a]);
    expect(moveExecution(w, b, -1)).toBe(w);
  });

  it('never mutates the input workout', () => {
    const before = addExecution(emptyWorkout(), ex('bench-press'));
    const snapshot = structuredClone(before);
    updateSet<StrengthSet>(before, before.executions[0].id, 0, { reps: 1 });
    addSet(before, before.executions[0].id, ex('bench-press'));
    expect(before).toEqual(snapshot);
  });
});

describe('copy and preview', () => {
  it('copies executions with new IDs and equal values', () => {
    const source = addExecution(addExecution(emptyWorkout(), ex('bench-press')), ex('plank'));
    const copy = copyExecutions(source);
    expect(copy.map((e) => e.sets)).toEqual(source.executions.map((e) => e.sets));
    expect(copy[0].id).not.toBe(source.executions[0].id);
  });

  it('builds a short preview', () => {
    let w = emptyWorkout();
    expect(previewText(w, (id) => id)).toBe('No exercises');
    for (const id of ['bench-press', 'pull-up', 'plank', 'dip', 'crunch']) w = addExecution(w, ex(id));
    expect(previewText(w, (id) => ex(id).name)).toBe('Bench Press, Pull-Up, Plank, +2 more');
  });
});
