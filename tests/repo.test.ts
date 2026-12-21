import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import { GymLogDB } from '../src/db';
import type { ExerciseDefinition } from '../src/model/exercise';
import type { StrengthSet } from '../src/model/workout';
import { addExecution, updateSet } from '../src/model/workout-ops';
import { Repo } from '../src/repo';

const ex = (id: string) => BUILT_IN_EXERCISES.find((e) => e.id === id)!;

let dbCounter = 0;
let clock: number;
let repo: Repo;

beforeEach(() => {
  clock = new Date('2026-12-21T10:00:00').getTime();
  repo = new Repo(new GymLogDB(`repo-test-${++dbCounter}`), 'device-a', () => clock++);
});

describe('workouts', () => {
  it('creates a workout for today', async () => {
    const w = await repo.createWorkout();
    expect(w.date).toBe('2026-12-21');
    expect(await repo.getWorkout(w.id)).toEqual(w);
  });

  it('lists newest first, several per day', async () => {
    const old = await repo.createWorkout('2026-12-01');
    const morning = await repo.createWorkout('2026-12-21');
    const evening = await repo.createWorkout('2026-12-21');
    expect((await repo.listWorkouts()).map((w) => w.id)).toEqual([evening.id, morning.id, old.id]);
  });

  it('sets sync metadata and derived exercise IDs on save', async () => {
    const w = await repo.createWorkout();
    const saved = await repo.saveWorkout(addExecution(addExecution(w, ex('bench-press')), ex('bench-press')));
    expect(saved.updatedAt).toBeGreaterThan(w.updatedAt);
    expect(saved.deviceId).toBe('device-a');
    expect(saved.exerciseIds).toEqual(['bench-press']);
  });

  it('soft-deletes: hidden from lists, still stored for sync', async () => {
    const w = await repo.createWorkout();
    await repo.deleteWorkout(w.id);
    expect(await repo.getWorkout(w.id)).toBeUndefined();
    expect(await repo.listWorkouts()).toEqual([]);
  });

  it('copies a workout with values but without the note', async () => {
    let src = await repo.createWorkout('2026-12-01');
    src = addExecution(src, ex('bench-press'));
    src = updateSet<StrengthSet>(src, src.executions[0].id, 0, { weightKg: 60, reps: 8 });
    src = await repo.saveWorkout({ ...src, note: 'felt strong' });

    const copy = await repo.copyWorkout(src.id);
    expect(copy.id).not.toBe(src.id);
    expect(copy.date).toBe('2026-12-21');
    expect(copy.note).toBeUndefined();
    expect(copy.executions[0].sets).toEqual([{ reps: 8, weightKg: 60, bodyweight: false }]);
    expect(copy.exerciseIds).toEqual(['bench-press']);
  });

  it('finds the last execution of an exercise to prefill from', async () => {
    const older = await repo.createWorkout('2026-12-01');
    await repo.saveWorkout(addExecution(older, ex('bench-press'))); // default 20 kg
    let newer = await repo.createWorkout('2026-12-10');
    newer = addExecution(newer, ex('bench-press'));
    newer = await repo.saveWorkout(updateSet<StrengthSet>(newer, newer.executions[0].id, 0, { weightKg: 65 }));
    const current = await repo.createWorkout();

    const last = await repo.lastExecution('bench-press', current.id);
    expect(last?.sets[0]).toMatchObject({ weightKg: 65 });
    expect(await repo.lastExecution('pull-up')).toBeUndefined();
  });
});

describe('custom exercises', () => {
  const input: Omit<ExerciseDefinition, 'id'> = {
    name: 'Landmine Press',
    kind: 'strength',
    primaryMuscle: 'shoulders',
    equipment: 'barbell',
  };

  it('creates with a UUID and lists together with built-ins', async () => {
    const r = await repo.createCustomExercise(input);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.exercise.id).toMatch(/^[0-9a-f-]{36}$/);
    const all = await repo.listExercises();
    expect(all).toHaveLength(BUILT_IN_EXERCISES.length + 1);
  });

  it('rejects empty and duplicate names (also against built-ins, case-insensitive)', async () => {
    expect(await repo.createCustomExercise({ ...input, name: '  ' })).toMatchObject({ ok: false, reason: 'name-empty' });
    expect(await repo.createCustomExercise({ ...input, name: 'bench press' })).toMatchObject({ ok: false, reason: 'name-taken' });
  });

  it('refuses to edit built-ins', async () => {
    expect(await repo.updateCustomExercise('bench-press', { name: 'X' })).toMatchObject({ ok: false, reason: 'built-in' });
  });

  it('allows any change while unused', async () => {
    const r = await repo.createCustomExercise(input);
    if (!r.ok) throw new Error();
    const u = await repo.updateCustomExercise(r.exercise.id, { kind: 'timed', perSide: true });
    expect(u).toMatchObject({ ok: true, exercise: { kind: 'timed', perSide: true } });
  });

  it('blocks kind / per-side changes once used, but allows renaming', async () => {
    const r = await repo.createCustomExercise(input);
    if (!r.ok) throw new Error();
    const w = await repo.createWorkout();
    await repo.saveWorkout(addExecution(w, r.exercise));

    expect(await repo.updateCustomExercise(r.exercise.id, { kind: 'cardio', perSide: true })).toEqual({
      ok: false,
      reason: 'in-use',
      fields: ['kind', 'perSide'],
    });
    expect(await repo.updateCustomExercise(r.exercise.id, { kind: 'strength', name: 'Landmine Shoulder Press' })).toMatchObject({
      ok: true,
      exercise: { name: 'Landmine Shoulder Press' },
    });
  });

  it('soft-deletes: hidden from picker, name still available for history', async () => {
    const r = await repo.createCustomExercise(input);
    if (!r.ok) throw new Error();
    await repo.deleteCustomExercise(r.exercise.id);
    expect((await repo.listExercises()).some((e) => e.id === r.exercise.id)).toBe(false);
    expect((await repo.getExercise(r.exercise.id))?.name).toBe('Landmine Press');
  });
});
