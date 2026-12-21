// Load/save workouts and exercises. All writes go through here, so sync metadata
// (updatedAt, deviceId, soft deletes) is always set correctly.
import { BUILT_IN_EXERCISES } from './data/exercises';
import type { GymLogDB } from './db';
import { localDate } from './model/dates';
import type { ExerciseDefinition } from './model/exercise';
import type { CustomExercise, Execution, Workout } from './model/workout';
import { copyExecutions, newId } from './model/workout-ops';

const BUILT_IN = new Map(BUILT_IN_EXERCISES.map((e) => [e.id, e]));
export const isBuiltIn = (id: string): boolean => BUILT_IN.has(id);

/** Fields that change the meaning of logged values. Locked once an exercise has been used. */
export const LOCKED_WHEN_USED = ['kind', 'perSide'] as const;
type LockedField = (typeof LOCKED_WHEN_USED)[number];

export type ExerciseInput = Omit<ExerciseDefinition, 'id'>;

export type ExerciseError =
  | { reason: 'not-found' }
  | { reason: 'built-in' }
  | { reason: 'name-empty' }
  | { reason: 'name-taken' }
  | { reason: 'in-use'; fields: LockedField[] };

export type ExerciseResult = { ok: true; exercise: CustomExercise } | ({ ok: false } & ExerciseError);

const byNewest = (a: Workout, b: Workout) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

export class Repo {
  constructor(
    private db: GymLogDB,
    private deviceId: string,
    private now: () => number = Date.now,
  ) {}

  // ---------- Workouts ----------

  async createWorkout(date = localDate(this.now())): Promise<Workout> {
    const t = this.now();
    const w: Workout = {
      id: newId(),
      date,
      executions: [],
      exerciseIds: [],
      createdAt: t,
      updatedAt: t,
      deviceId: this.deviceId,
    };
    await this.db.workouts.add(w);
    return w;
  }

  /** New workout with the same name, exercises and set values as the source (no note). */
  async copyWorkout(sourceId: string, date = localDate(this.now())): Promise<Workout> {
    const source = await this.getWorkout(sourceId);
    if (!source) throw new Error(`Workout ${sourceId} not found`);
    const w = await this.createWorkout(date);
    return this.saveWorkout({ ...w, name: source.name, executions: copyExecutions(source) });
  }

  async saveWorkout(w: Workout): Promise<Workout> {
    const saved: Workout = {
      ...w,
      exerciseIds: [...new Set(w.executions.map((e) => e.exerciseId))],
      updatedAt: this.now(),
      deviceId: this.deviceId,
    };
    await this.db.workouts.put(saved);
    return saved;
  }

  async getWorkout(id: string): Promise<Workout | undefined> {
    const w = await this.db.workouts.get(id);
    return w && !w.deletedAt ? w : undefined;
  }

  /** Newest first. */
  async listWorkouts(): Promise<Workout[]> {
    const all = await this.db.workouts.orderBy('[date+createdAt]').reverse().toArray();
    return all.filter((w) => !w.deletedAt);
  }

  async deleteWorkout(id: string): Promise<void> {
    const w = await this.db.workouts.get(id);
    if (!w || w.deletedAt) return;
    const t = this.now();
    await this.db.workouts.put({ ...w, deletedAt: t, updatedAt: t, deviceId: this.deviceId });
  }

  /** All (not deleted) workouts containing any of the exercises. For PR calculation. */
  async workoutsWithExercises(exerciseIds: string[]): Promise<Workout[]> {
    if (exerciseIds.length === 0) return [];
    const list = await this.db.workouts.where('exerciseIds').anyOf(exerciseIds).distinct().toArray();
    return list.filter((w) => !w.deletedAt);
  }

  /** Removes workouts without exercises, name and note (e.g. "new workout" opened and left). Returns how many. */
  async deleteEmptyWorkouts(): Promise<number> {
    const empty = (await this.listWorkouts()).filter((w) => w.executions.length === 0 && !w.name?.trim() && !w.note?.trim());
    for (const w of empty) await this.deleteWorkout(w.id);
    return empty.length;
  }

  /** Exercise IDs from the latest workouts, most recent first, without duplicates. */
  async recentExerciseIds(limit: number): Promise<string[]> {
    const ids: string[] = [];
    for (const w of await this.listWorkouts()) {
      for (const e of w.executions) if (!ids.includes(e.exerciseId)) ids.push(e.exerciseId);
      if (ids.length >= limit) break;
    }
    return ids.slice(0, limit);
  }

  /** The most recent execution of an exercise, used to prefill a newly added exercise. */
  async lastExecution(exerciseId: string, excludeWorkoutId?: string): Promise<Execution | undefined> {
    const workouts = (await this.db.workouts.where('exerciseIds').equals(exerciseId).toArray())
      .filter((w) => !w.deletedAt && w.id !== excludeWorkoutId)
      .sort(byNewest);
    const executions = workouts[0]?.executions.filter((e) => e.exerciseId === exerciseId) ?? [];
    return executions[executions.length - 1];
  }

  // ---------- Exercises ----------

  /** Built-ins + custom (not deleted), sorted by name. For the exercise picker. */
  async listExercises(): Promise<ExerciseDefinition[]> {
    const custom = (await this.db.exercises.toArray()).filter((e) => !e.deletedAt);
    return [...BUILT_IN_EXERCISES, ...custom].sort((a, b) => a.name.localeCompare(b.name));
  }

  /** All exercises by ID, including deleted custom ones (for showing names in old workouts). */
  async exerciseMap(): Promise<Map<string, ExerciseDefinition>> {
    const custom = await this.db.exercises.toArray();
    return new Map<string, ExerciseDefinition>([...BUILT_IN_EXERCISES, ...custom].map((e) => [e.id, e]));
  }

  /** Also returns deleted custom exercises, so old workouts can still show their names. */
  async getExercise(id: string): Promise<ExerciseDefinition | undefined> {
    return BUILT_IN.get(id) ?? (await this.db.exercises.get(id));
  }

  async isExerciseUsed(id: string): Promise<boolean> {
    return (await this.countWorkoutsUsing(id)) > 0;
  }

  /** Number of (not deleted) workouts that contain the exercise. */
  async countWorkoutsUsing(id: string): Promise<number> {
    return this.db.workouts
      .where('exerciseIds')
      .equals(id)
      .filter((w) => !w.deletedAt)
      .count();
  }

  /** Custom exercises only (not deleted), sorted by name. */
  async listCustomExercises(): Promise<CustomExercise[]> {
    const custom = (await this.db.exercises.toArray()).filter((e) => !e.deletedAt);
    return custom.sort((a, b) => a.name.localeCompare(b.name));
  }

  async createCustomExercise(input: ExerciseInput): Promise<ExerciseResult> {
    const nameError = await this.checkName(input.name);
    if (nameError) return { ok: false, ...nameError };
    const t = this.now();
    const exercise: CustomExercise = {
      ...input,
      name: input.name.trim(),
      id: newId(),
      createdAt: t,
      updatedAt: t,
      deviceId: this.deviceId,
    };
    await this.db.exercises.add(exercise);
    return { ok: true, exercise };
  }

  /** Name and muscles can always change. Kind and per-side are locked once the exercise has been used. */
  async updateCustomExercise(id: string, changes: Partial<ExerciseInput>): Promise<ExerciseResult> {
    if (isBuiltIn(id)) return { ok: false, reason: 'built-in' };
    const current = await this.db.exercises.get(id);
    if (!current || current.deletedAt) return { ok: false, reason: 'not-found' };

    // perSide: "not set" and false mean the same.
    const norm = (f: LockedField, v: unknown) => (f === 'perSide' ? !!v : v);
    const lockedChanges = LOCKED_WHEN_USED.filter((f) => f in changes && norm(f, changes[f]) !== norm(f, current[f]));
    if (lockedChanges.length > 0 && (await this.isExerciseUsed(id))) {
      return { ok: false, reason: 'in-use', fields: lockedChanges };
    }
    if (changes.name !== undefined) {
      const nameError = await this.checkName(changes.name, id);
      if (nameError) return { ok: false, ...nameError };
    }

    const exercise: CustomExercise = {
      ...current,
      ...changes,
      name: (changes.name ?? current.name).trim(),
      updatedAt: this.now(),
      deviceId: this.deviceId,
    };
    await this.db.exercises.put(exercise);
    return { ok: true, exercise };
  }

  /** Soft delete. Allowed even when used: old workouts keep showing the name. */
  async deleteCustomExercise(id: string): Promise<void> {
    const e = await this.db.exercises.get(id);
    if (!e || e.deletedAt) return;
    const t = this.now();
    await this.db.exercises.put({ ...e, deletedAt: t, updatedAt: t, deviceId: this.deviceId });
  }

  private async checkName(name: string, ownId?: string): Promise<ExerciseError | null> {
    const wanted = name.trim().toLowerCase();
    if (!wanted) return { reason: 'name-empty' };
    const taken = (await this.listExercises()).some((e) => e.id !== ownId && e.name.toLowerCase() === wanted);
    return taken ? { reason: 'name-taken' } : null;
  }
}
