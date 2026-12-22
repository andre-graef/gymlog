// URL ↔ screen mapping. Hash-based (#/workout/123) because GitHub Pages cannot serve
// deep links for single-page apps.

export interface ExerciseFormParams {
  /** Edit this custom exercise. Absent = create a new one. */
  id?: string;
  /** Prefill the name (from the picker search). */
  prefillName?: string;
  /** After saving, add the new exercise to this workout. */
  addTo?: string;
  /** Prefill all values from this exercise ("create new instead"). */
  from?: string;
}

export type Route =
  | { name: 'home' }
  | { name: 'workout'; id: string }
  | { name: 'add-exercise'; workoutId: string }
  | { name: 'exercises' }
  | { name: 'history' }
  | { name: 'exercise-history'; exerciseId: string }
  | { name: 'help' }
  | ({ name: 'exercise-form' } & ExerciseFormParams)
  | { name: 'info' };

export function parseRoute(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(query);
  const opt = (k: string) => q.get(k) || undefined;

  if (parts[0] === 'workout' && parts[1]) {
    return parts[2] === 'add' ? { name: 'add-exercise', workoutId: parts[1] } : { name: 'workout', id: parts[1] };
  }
  if (parts[0] === 'exercises') {
    if (parts[1] === 'new') {
      return { name: 'exercise-form', ...clean({ prefillName: opt('name'), addTo: opt('addTo'), from: opt('from') }) };
    }
    if (parts[1]) return { name: 'exercise-form', id: parts[1] };
    return { name: 'exercises' };
  }
  if (parts[0] === 'history') return parts[1] ? { name: 'exercise-history', exerciseId: parts[1] } : { name: 'history' };
  if (parts[0] === 'help') return { name: 'help' };
  if (parts[0] === 'info') return { name: 'info' };
  return { name: 'home' };
}

function clean<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export const paths = {
  home: () => '/',
  workout: (id: string) => `/workout/${id}`,
  addExercise: (workoutId: string) => `/workout/${workoutId}/add`,
  exercises: () => '/exercises',
  editExercise: (id: string) => `/exercises/${encodeURIComponent(id)}`,
  newExercise: (p: Omit<ExerciseFormParams, 'id'> = {}) => {
    const q = new URLSearchParams(clean({ name: p.prefillName, addTo: p.addTo, from: p.from }) as Record<string, string>).toString();
    return q ? `/exercises/new?${q}` : '/exercises/new';
  },
  history: () => '/history',
  exerciseHistory: (exerciseId: string) => `/history/${encodeURIComponent(exerciseId)}`,
  help: () => '/help',
  info: () => '/info',
};
