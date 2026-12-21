// Pure functions to edit a workout. They never mutate the input; the UI calls them and then saves the result.
import type { ExerciseDefinition } from './exercise';
import type { CardioSet, Execution, StrengthSet, TimedSet, Workout } from './workout';

export const newId = (): string => crypto.randomUUID();

export function defaultSet(exercise: ExerciseDefinition): StrengthSet | CardioSet | TimedSet {
  switch (exercise.kind) {
    case 'strength':
      return { reps: 6, weightKg: exercise.equipment === 'barbell' ? 20 : 0, bodyweight: exercise.equipment === 'bodyweight' };
    case 'cardio':
      return { distanceM: 0, durationS: 0 };
    case 'timed':
      return { durationS: 30 };
  }
}

/**
 * Adds an exercise at the end. If `previous` (the last execution of the same exercise) is given,
 * its sets are copied as the starting point, so the user only dials the increase.
 */
export function addExecution(w: Workout, exercise: ExerciseDefinition, previous?: Execution): Workout {
  const sets =
    previous && previous.kind === exercise.kind && previous.sets.length > 0
      ? previous.sets.map((s) => ({ ...s }))
      : [defaultSet(exercise)];
  const execution = { id: newId(), exerciseId: exercise.id, kind: exercise.kind, sets } as Execution;
  return { ...w, executions: [...w.executions, execution] };
}

export function removeExecution(w: Workout, executionId: string): Workout {
  return { ...w, executions: w.executions.filter((e) => e.id !== executionId) };
}

/** Moves an execution up (-1) or down (+1). */
export function moveExecution(w: Workout, executionId: string, direction: -1 | 1): Workout {
  const i = w.executions.findIndex((e) => e.id === executionId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= w.executions.length) return w;
  const executions = [...w.executions];
  [executions[i], executions[j]] = [executions[j], executions[i]];
  return { ...w, executions };
}

function mapExecution(w: Workout, executionId: string, fn: (e: Execution) => Execution): Workout {
  return { ...w, executions: w.executions.map((e) => (e.id === executionId ? fn(e) : e)) };
}

/** Adds a set that copies the values of the last set (or defaults if there is none). */
export function addSet(w: Workout, executionId: string, exercise: ExerciseDefinition): Workout {
  return mapExecution(w, executionId, (e) => {
    const last = e.sets[e.sets.length - 1];
    const next = last ? { ...last } : defaultSet(exercise);
    return { ...e, sets: [...e.sets, next] } as Execution;
  });
}

export function updateSet<S extends StrengthSet | CardioSet | TimedSet>(
  w: Workout,
  executionId: string,
  setIndex: number,
  changes: Partial<S>,
): Workout {
  return mapExecution(
    w,
    executionId,
    (e) => ({ ...e, sets: e.sets.map((s, i) => (i === setIndex ? { ...s, ...changes } : s)) }) as Execution,
  );
}

export function removeSet(w: Workout, executionId: string, setIndex: number): Workout {
  return mapExecution(w, executionId, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== setIndex) }) as Execution);
}

/** Copy for a new workout: same exercises and set values, new IDs, no note. */
export function copyExecutions(source: Workout): Execution[] {
  return source.executions.map((e) => ({ ...e, id: newId(), sets: e.sets.map((s) => ({ ...s })) }) as Execution);
}

/** Short preview for the copy list, e.g. "Bench Press, Pull-Up, +2 more". */
export function previewText(w: Workout, nameOf: (exerciseId: string) => string, max = 3): string {
  const names = w.executions.map((e) => nameOf(e.exerciseId));
  if (names.length === 0) return 'No exercises';
  const shown = names.slice(0, max).join(', ');
  return names.length > max ? `${shown}, +${names.length - max} more` : shown;
}
