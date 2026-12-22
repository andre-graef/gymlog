import { useEffect, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { confirmDialog } from '../components/confirm';
import { TrashIcon } from '../components/icons';
import { formatDate } from '../model/dates';
import type { ExerciseDefinition } from '../model/exercise';
import type { Workout } from '../model/workout';
import { previewText } from '../model/workout-ops';
import { navigate } from '../router';
import { paths } from '../routes';
import { flushSaves } from '../save-queue';
import { login } from '../auth';
import { SYNC_BADGE } from '../sync/messages';
import { onSyncedData, requestSync, useSyncState } from '../sync/scheduler';

export function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [exercises, setExercises] = useState<Map<string, ExerciseDefinition>>(new Map());

  const sync = useSyncState();

  const load = async () => {
    await flushSaves();
    await repo.deleteEmptyWorkouts();
    const [list, map] = await Promise.all([repo.listWorkouts(), repo.exerciseMap()]);
    setExercises(map);
    setWorkouts(list);
  };

  useEffect(() => {
    void load();
    // Back on Home (e.g. after DONE): sync, unless it just happened at start-up.
    void requestSync({ ifOlderThanMs: 30_000 });
    return onSyncedData(() => void load());
  }, []);

  const nameOf = (id: string) => exercises.get(id)?.name ?? 'Unknown';

  async function newWorkout() {
    const w = await repo.createWorkout();
    navigate(paths.workout(w.id));
  }

  async function copy(source: Workout) {
    const w = await repo.copyWorkout(source.id);
    navigate(paths.workout(w.id));
  }

  async function remove(w: Workout) {
    const title = w.name?.trim() || formatDate(w.date);
    if (!(await confirmDialog(`DELETE WORKOUT "${title.toUpperCase()}"?`, 'DELETE'))) return;
    await repo.deleteWorkout(w.id);
    setWorkouts((list) => list?.filter((x) => x.id !== w.id) ?? null);
  }

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">GYMLOG</span>
        <button
          class={`sync-badge ${sync.status}`}
          aria-label={`Sync status: ${SYNC_BADGE[sync.status] || 'not synced yet'}`}
          // Tapping is the way to log in again (never automatic in the middle of using the app).
          onClick={() => (sync.status === 'login-needed' ? login(false) : void requestSync())}
        >
          {SYNC_BADGE[sync.status]}
        </button>
        <button class="burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span />
          <span />
          <span />
        </button>
      </header>

      {menuOpen && (
        <>
          <div class="menu-backdrop" onClick={() => setMenuOpen(false)} />
          <nav class="menu">
            <button
              class="menu-item"
              onClick={() => {
                setMenuOpen(false);
                navigate(paths.exercises());
              }}
            >
              MY EXERCISES
            </button>
            <button
              class="menu-item"
              onClick={() => {
                setMenuOpen(false);
                navigate(paths.history());
              }}
            >
              HISTORY
            </button>
            <button
              class="menu-item"
              onClick={() => {
                setMenuOpen(false);
                navigate(paths.help());
              }}
            >
              HELP
            </button>
            <button
              class="menu-item"
              onClick={() => {
                setMenuOpen(false);
                navigate(paths.info());
              }}
            >
              INFO
            </button>
          </nav>
        </>
      )}

      <main class="content list">
        {workouts?.length === 0 && <p class="empty">NO WORKOUTS YET</p>}
        {workouts?.map((w) => (
          <div class="workout-row" key={w.id}>
            <button class="list-row" onClick={() => navigate(paths.workout(w.id))}>
              <span class="list-title">{w.name?.trim() || formatDate(w.date)}</span>
              {w.name?.trim() && <span class="list-date">{formatDate(w.date)}</span>}
              <span class="list-sub">{previewText(w, nameOf)}</span>
            </button>
            <button class="chip copy-btn" aria-label={`Copy workout from ${formatDate(w.date)}`} onClick={() => copy(w)}>
              COPY
            </button>
            <button class="icon-btn trash-btn" aria-label={`Delete workout from ${formatDate(w.date)}`} onClick={() => remove(w)}>
              <TrashIcon />
            </button>
          </div>
        ))}
      </main>

      <footer class="bottombar">
        <button onClick={newWorkout}>+ NEW WORKOUT</button>
      </footer>
    </div>
  );
}
