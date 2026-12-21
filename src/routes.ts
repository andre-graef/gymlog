// URL ↔ screen mapping. Hash-based (#/workout/123) because GitHub Pages cannot serve
// deep links for single-page apps.

export type Route =
  | { name: 'home' }
  | { name: 'workout'; id: string }
  | { name: 'add-exercise'; workoutId: string }
  | { name: 'info' };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'workout' && parts[1]) {
    return parts[2] === 'add' ? { name: 'add-exercise', workoutId: parts[1] } : { name: 'workout', id: parts[1] };
  }
  if (parts[0] === 'info') return { name: 'info' };
  return { name: 'home' };
}

export const paths = {
  home: () => '/',
  workout: (id: string) => `/workout/${id}`,
  addExercise: (workoutId: string) => `/workout/${workoutId}/add`,
  info: () => '/info',
};
