// All exercises ever done with their records.
import { useEffect, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { CrownIcon, TrophyIcon } from '../components/icons';
import { formatDate } from '../model/dates';
import type { ExerciseDefinition } from '../model/exercise';
import { type ExerciseRecords, allRecords, formatBestSet, formatBestTotal } from '../model/records';
import { back } from '../router';

interface Row {
  exercise: ExerciseDefinition;
  records: ExerciseRecords;
}

export function Records() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      const [workouts, exercises] = await Promise.all([repo.listWorkouts(), repo.exerciseMap()]);
      const list: Row[] = [];
      for (const [id, records] of allRecords(workouts)) {
        const exercise = exercises.get(id);
        if (exercise && (records.bestSet || records.bestTotal)) list.push({ exercise, records });
      }
      setRows(list.sort((a, b) => a.exercise.name.localeCompare(b.exercise.name)));
    })();
  }, []);

  const q = query.trim().toLowerCase();
  const shown = rows?.filter((r) => r.exercise.name.toLowerCase().includes(q));

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">RECORDS</span>
        <button class="topbar-btn" onClick={() => back()}>
          BACK
        </button>
      </header>

      {rows && rows.length > 0 && (
        <div class="picker-tools">
          <input
            class="search"
            type="search"
            placeholder="SEARCH"
            aria-label="Search records"
            value={query}
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
          />
          <div class="chips-spacer" />
        </div>
      )}

      <main class="content list">
        {rows?.length === 0 && <p class="empty">NO RECORDS YET - GO LIFT SOMETHING!</p>}
        {shown?.map(({ exercise, records }) => (
          <section class="record-row" key={exercise.id}>
            <h3 class="list-title">{exercise.name}</h3>
            {records.bestSet && (
              <p class="record-entry">
                <TrophyIcon label="Best set" />
                <span class="record-value">{formatBestSet(records.bestSet, exercise.equipment === 'bodyweight')}</span>
                <span class="record-date">{formatDate(records.bestSet.date)}</span>
              </p>
            )}
            {records.bestTotal && (
              <p class="record-entry">
                <CrownIcon label="Best total" />
                <span class="record-value">{formatBestTotal(records.bestTotal)}</span>
                <span class="record-date">{formatDate(records.bestTotal.date)}</span>
              </p>
            )}
          </section>
        ))}
        {rows && rows.length > 0 && shown?.length === 0 && <p class="empty">NOTHING FOUND</p>}
      </main>
    </div>
  );
}
