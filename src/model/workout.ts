import type { ExerciseDefinition } from './exercise';

/** weightKg: total load in kg (0.5 steps). For bodyweight sets it is the ADDED weight (can be negative = assisted). */
export interface StrengthSet {
  reps: number;
  weightKg: number;
  bodyweight: boolean;
}

/** 0 means "not tracked" (e.g. treadmill without distance). */
export interface CardioSet {
  distanceM: number;
  durationS: number;
}

export interface TimedSet {
  durationS: number;
}

interface ExecutionBase {
  /** UUID */
  id: string;
  exerciseId: string;
}

/** One exercise inside a workout. `kind` is stored so the data stays readable without the exercise definition. */
export type Execution =
  | (ExecutionBase & { kind: 'strength'; sets: StrengthSet[] })
  | (ExecutionBase & { kind: 'cardio'; sets: CardioSet[] })
  | (ExecutionBase & { kind: 'timed'; sets: TimedSet[] });

export interface SyncMeta {
  createdAt: number;
  /** Changes on every save; sync keeps the newer record. */
  updatedAt: number;
  /** Soft delete: set instead of removing, so sync does not bring the record back. */
  deletedAt?: number;
  /** Device that saved last. Sync tie-breaker. */
  deviceId: string;
}

export interface Workout extends SyncMeta {
  /** UUID */
  id: string;
  /** Local calendar date, YYYY-MM-DD. Several workouts per day are allowed. */
  date: string;
  /** Optional, e.g. "Leg Day". Kept when copying. */
  name?: string;
  note?: string;
  /** In display order. */
  executions: Execution[];
  /** Derived from executions on save. Indexed for "all workouts with exercise X" (history, PRs). */
  exerciseIds: string[];
}

export type CustomExercise = ExerciseDefinition & SyncMeta;
