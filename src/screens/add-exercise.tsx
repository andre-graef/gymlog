import { useEffect, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { type ExerciseDefinition, MUSCLES, type Muscle } from '../model/exercise';
import { addExecution } from '../model/workout-ops';
import { back } from '../router';
import { flushSaves } from '../save-queue';
import { SCROLL_TO_END_KEY } from './workout';

type Filter = 'all' | 'cardio' | Muscle;
const FILTERS: Filter[] = ['all', ...MUSCLES, 'cardio'];
const RECENT_COUNT = 8;

const label = (f: string) => f.replace('-', ' ').toUpperCase();

export function AddExercise({ workoutId }: { workoutId: string }) {
  const [all, setAll] = useState<ExerciseDefinition[]>([]);
  const [recent, setRecent] = useState<ExerciseDefinition[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const [list, recentIds] = await Promise.all([repo.listExercises(), repo.recentExerciseIds(RECENT_COUNT)]);
      setAll(list);
      setRecent(recentIds.map((id) => list.find((e) => e.id === id)).filter((e): e is ExerciseDefinition => !!e));
    })();
  }, []);

  async function pick(exercise: ExerciseDefinition) {
    if (busy) return;
    setBusy(true);
    await flushSaves();
    const w = await repo.getWorkout(workoutId);
    if (w) {
      const previous = await repo.lastExecution(exercise.id, workoutId);
      await repo.saveWorkout(addExecution(w, exercise, previous));
      sessionStorage.setItem(SCROLL_TO_END_KEY, '1');
    }
    back();
  }

  const q = query.trim().toLowerCase();
  const matches = all.filter(
    (e) =>
      (filter === 'all' || (filter === 'cardio' ? e.kind === 'cardio' : e.primaryMuscle === filter)) &&
      e.name.toLowerCase().includes(q),
  );
  const showRecent = !q && filter === 'all' && recent.length > 0;

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">ADD EXERCISE</span>
        <button class="topbar-btn" onClick={() => back()}>
          CANCEL
        </button>
      </header>

      <div class="picker-tools">
        <input
          class="search"
          type="search"
          placeholder="SEARCH"
          aria-label="Search exercises"
          value={query}
          onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
        />
        <div class="chips" role="group" aria-label="Filter by muscle">
          {FILTERS.map((f) => (
            <button key={f} class={f === filter ? 'chip active' : 'chip'} aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {label(f)}
            </button>
          ))}
        </div>
      </div>

      <main class="content list">
        {showRecent && (
          <>
            <h3 class="list-heading">RECENT</h3>
            {recent.map((e) => (
              <ExerciseRow key={`r-${e.id}`} exercise={e} onPick={pick} />
            ))}
            <h3 class="list-heading">ALL</h3>
          </>
        )}
        {matches.map((e) => (
          <ExerciseRow key={e.id} exercise={e} onPick={pick} />
        ))}
        {all.length > 0 && matches.length === 0 && <p class="empty">NOTHING FOUND</p>}
      </main>
    </div>
  );
}

function ExerciseRow({ exercise: e, onPick }: { exercise: ExerciseDefinition; onPick: (e: ExerciseDefinition) => void }) {
  const details = [e.kind === 'cardio' ? 'cardio' : e.primaryMuscle, e.equipment !== 'none' ? e.equipment : null]
    .filter(Boolean)
    .map((d) => label(d!))
    .join(' · ');
  return (
    <button class="list-row" onClick={() => onPick(e)}>
      <span class="list-title">{e.name}</span>
      <span class="list-sub">{details}</span>
    </button>
  );
}
