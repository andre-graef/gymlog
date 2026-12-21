// Custom exercises: list, delete, entry to create/edit.
import { useEffect, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { confirmDialog } from '../components/confirm';
import { TrashIcon } from '../components/icons';
import { label } from '../model/labels';
import type { CustomExercise } from '../model/workout';
import { back, navigate } from '../router';
import { paths } from '../routes';

export function Exercises() {
  const [list, setList] = useState<CustomExercise[] | null>(null);

  useEffect(() => {
    repo.listCustomExercises().then(setList);
  }, []);

  async function remove(e: CustomExercise) {
    if (!(await confirmDialog(`DELETE "${e.name.toUpperCase()}"? OLD WORKOUTS KEEP SHOWING IT.`, 'DELETE'))) return;
    await repo.deleteCustomExercise(e.id);
    setList((l) => l?.filter((x) => x.id !== e.id) ?? null);
  }

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">MY EXERCISES</span>
        <button class="topbar-btn" onClick={() => back()}>
          BACK
        </button>
      </header>

      <main class="content list">
        {list?.length === 0 && <p class="empty">NO CUSTOM EXERCISES YET</p>}
        {list?.map((e) => (
          <div class="workout-row" key={e.id}>
            <button class="list-row" onClick={() => navigate(paths.editExercise(e.id))}>
              <span class="list-title">{e.name}</span>
              <span class="list-sub">
                {[label(e.kind), e.primaryMuscle && label(e.primaryMuscle), e.equipment !== 'none' && label(e.equipment)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </button>
            <button class="icon-btn trash-btn" aria-label={`Delete ${e.name}`} onClick={() => remove(e)}>
              <TrashIcon />
            </button>
          </div>
        ))}
      </main>

      <footer class="bottombar">
        <button onClick={() => navigate(paths.newExercise())}>+ NEW EXERCISE</button>
      </footer>
    </div>
  );
}
