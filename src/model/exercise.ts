/** Never remove or rename an entry: exercises refer to them. tests/exercises.test.ts guards this. */
export const MUSCLES = [
  'chest',
  'back',
  'traps',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lower-back',
  'glutes',
  'hip-flexors',
  'adductors',
  'quads',
  'hamstrings',
  'calves',
] as const;
export type Muscle = (typeof MUSCLES)[number];

/**
 * strength: sets have reps + weight (kg, 0.5 steps; for bodyweight exercises = added weight)
 * cardio:   sets have distance (m) + duration (s)
 * timed:    sets have duration (s) — stretching, mobility, holds
 */
export const EXERCISE_KINDS = ['strength', 'cardio', 'timed'] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

/** 'bodyweight' also means: new sets default to bodyweight. */
export const EQUIPMENT = ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other', 'none'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export interface ExerciseDefinition {
  /** Built-ins: readable slug, never changes or disappears. Custom: UUID. */
  id: string;
  name: string;
  kind: ExerciseKind;
  /** Required for strength and timed, optional for cardio. */
  primaryMuscle?: Muscle;
  secondaryMuscles?: Muscle[];
  equipment: Equipment;
  /** Logged values are per side: weight per dumbbell, duration per side. */
  perSide?: boolean;
}
