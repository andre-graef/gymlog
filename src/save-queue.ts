// Autosave for the workout being edited. Every change is queued and written shortly after
// (holding a +/- button produces many changes per second). Pending changes are written
// immediately when the app goes to the background or another screen needs fresh data.
import { repo } from './app-repo';
import type { Workout } from './model/workout';

const DELAY_MS = 300;

let pending: Workout | null = null;
let timer: number | undefined;
let chain: Promise<unknown> = Promise.resolve();

export function queueSave(w: Workout): void {
  if (pending && pending.id !== w.id) void flushSaves();
  pending = w;
  clearTimeout(timer);
  timer = window.setTimeout(() => void flushSaves(), DELAY_MS);
}

/** Writes pending changes now. Resolves when all queued writes are done. */
export function flushSaves(): Promise<void> {
  clearTimeout(timer);
  const w = pending;
  pending = null;
  if (w) chain = chain.then(() => repo.saveWorkout(w)).catch((e) => console.error('Saving workout failed', e));
  return chain.then(() => undefined);
}

window.addEventListener('pagehide', () => void flushSaves());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flushSaves();
});
