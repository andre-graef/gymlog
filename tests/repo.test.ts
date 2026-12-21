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

  it('copies a workout with name and values but without the note', async () => {
    let src = await repo.createWorkout('2026-12-01');
    src = addExecution(src, ex('bench-press'));
    src = updateSet<StrengthSet>(src, src.executions[0].id, 0, { weightKg: 60, reps: 8 });
    src = await repo.saveWorkout({ ...src, name: 'Push Day', note: 'felt strong' });

    const copy = await repo.copyWorkout(src.id);
    expect(copy.id).not.toBe(src.id);
    expect(copy.date).toBe('2026-12-21');
    expect(copy.name).toBe('Push Day');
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

describe('helpers for screens', () => {
  it('deletes empty workouts but keeps ones with exercises, a name or a note', async () => {
    const empty = await repo.createWorkout();
    const withNote = await repo.saveWorkout({ ...(await repo.createWorkout()), note: 'rest day' });
    const withName = await repo.saveWorkout({ ...(await repo.createWorkout()), name: 'Leg Day' });
    const withExercise = await repo.saveWorkout(addExecution(await repo.createWorkout(), ex('plank')));

    expect(await repo.deleteEmptyWorkouts()).toBe(1);
    const ids = (await repo.listWorkouts()).map((w) => w.id);
    expect(ids).not.toContain(empty.id);
    expect(ids).toEqual(expect.arrayContaining([withNote.id, withName.id, withExercise.id]));
  });

  it('finds workouts containing any of the given exercises, without duplicates', async () => {
    const a = await repo.saveWorkout(addExecution(addExecution(await repo.createWorkout(), ex('plank')), ex('dip')));
    await repo.saveWorkout(addExecution(await repo.createWorkout(), ex('crunch')));
    const deleted = await repo.saveWorkout(addExecution(await repo.createWorkout(), ex('plank')));
    await repo.deleteWorkout(deleted.id);
    expect((await repo.workoutsWithExercises(['plank', 'dip'])).map((w) => w.id)).toEqual([a.id]);
    expect(await repo.workoutsWithExercises([])).toEqual([]);
  });

  it('lists recently used exercises, newest first, unique', async () => {
    await repo.saveWorkout(addExecution(addExecution(await repo.createWorkout('2026-12-01'), ex('plank')), ex('dip')));
    await repo.saveWorkout(addExecution(addExecution(await repo.createWorkout('2026-12-10'), ex('bench-press')), ex('plank')));
    expect(await repo.recentExerciseIds(10)).toEqual(['bench-press', 'plank', 'dip']);
    expect(await repo.recentExerciseIds(2)).toEqual(['bench-press', 'plank']);
  });

  it('maps exercise IDs to definitions, including deleted custom ones', async () => {
    const r = await repo.createCustomExercise({ name: 'Old Thing', kind: 'strength', primaryMuscle: 'chest', equipment: 'other' });
    if (!r.ok) throw new Error();
    await repo.deleteCustomExercise(r.exercise.id);
    const map = await repo.exerciseMap();
    expect(map.get('bench-press')?.name).toBe('Bench Press');
    expect(map.get(r.exercise.id)?.name).toBe('Old Thing');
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

  it('treats per-side "not set" and false as equal (no false lock)', async () => {
    const r = await repo.createCustomExercise(input);
    if (!r.ok) throw new Error();
    await repo.saveWorkout(addExecution(await repo.createWorkout(), r.exercise));
    expect(await repo.updateCustomExercise(r.exercise.id, { ...input, perSide: false, name: 'Landmine Press' })).toMatchObject({ ok: true });
    expect(await repo.countWorkoutsUsing(r.exercise.id)).toBe(1);
    expect((await repo.listCustomExercises()).map((e) => e.name)).toEqual(['Landmine Press']);
  });

  it('soft-deletes: hidden from picker, name still available for history', async () => {
    const r = await repo.createCustomExercise(input);
    if (!r.ok) throw new Error();
    await repo.deleteCustomExercise(r.exercise.id);
    expect((await repo.listExercises()).some((e) => e.id === r.exercise.id)).toBe(false);
    expect((await repo.getExercise(r.exercise.id))?.name).toBe('Landmine Press');
  });
});
