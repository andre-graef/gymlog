// History: every exercise ever done (most recent first) → per-exercise records, chart and sessions.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { CrownIcon, TrophyIcon } from '../components/icons';
import { type ChartPoint, ProgressChart } from '../components/progress-chart';
import { formatDate, localDate } from '../model/dates';
import type { ExerciseDefinition } from '../model/exercise';
import {
  type Metric,
  RANGES,
  type Range,
  chartUnit,
  chartValue,
  dayNumber,
  UNIT_LABEL,
  formatAxis,
  rangeStart,
  setsSummary,
} from '../model/history';
import { type TimelineEntry, allRecords, exerciseTimeline, formatBestSet, formatBestTotal } from '../model/records';
import { back, navigate } from '../router';
import { paths } from '../routes';

// ---------- List ----------

export function HistoryList() {
  const [rows, setRows] = useState<{ exercise: ExerciseDefinition; last: string }[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      const [workouts, exercises] = await Promise.all([repo.listWorkouts(), repo.exerciseMap()]);
      const last = new Map<string, string>(); // workouts are newest first
      for (const w of workouts) for (const e of w.executions) if (!last.has(e.exerciseId)) last.set(e.exerciseId, w.date);
      setRows(
        [...last].flatMap(([id, date]) => {
          const exercise = exercises.get(id);
          return exercise ? [{ exercise, last: date }] : [];
        }),
      );
    })();
  }, []);

  const q = query.trim().toLowerCase();
  const shown = rows?.filter((r) => r.exercise.name.toLowerCase().includes(q));

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">HISTORY</span>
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
            aria-label="Search exercises"
            value={query}
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
          />
          <div class="chips-spacer" />
        </div>
      )}

      <main class="content list">
        {rows?.length === 0 && <p class="empty">NO WORKOUTS YET - GO LIFT SOMETHING!</p>}
        {shown?.map(({ exercise, last }) => (
          <button class="list-row" key={exercise.id} onClick={() => navigate(paths.exerciseHistory(exercise.id))}>
            <span class="list-title">{exercise.name}</span>
            <span class="list-sub">LAST: {formatDate(last)}</span>
          </button>
        ))}
        {rows && rows.length > 0 && shown?.length === 0 && <p class="empty">NOTHING FOUND</p>}
      </main>
    </div>
  );
}

// ---------- One exercise ----------

/** Chart switch + range survive opening a workout and coming back. */
const VIEW_KEY = 'gymlog.historyView';
function loadView(): { metric: Metric; range: Range } {
  try {
    const v = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? '');
    if ((v.metric === 'best' || v.metric === 'total') && RANGES.includes(v.range)) return v;
  } catch {
    // default below
  }
  return { metric: 'best', range: '3M' };
}

export function ExerciseHistory({ exerciseId }: { exerciseId: string }) {
  const [exercise, setExercise] = useState<ExerciseDefinition | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[] | null>(null);
  const [view, setView] = useState(loadView);
  /** Execution ID of the selected chart point; null = latest point. */
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const [e, workouts] = await Promise.all([repo.getExercise(exerciseId), repo.workoutsWithExercises([exerciseId])]);
      if (!e) {
        navigate(paths.history(), { replace: true });
        return;
      }
      setExercise(e);
      setTimeline(exerciseTimeline(exerciseId, workouts));
    })();
  }, [exerciseId]);

  useEffect(() => sessionStorage.setItem(VIEW_KEY, JSON.stringify(view)), [view]);

  const today = localDate(Date.now());
  const chart = useMemo(() => {
    if (!timeline || !exercise) return null;
    const unit = chartUnit(exercise.kind, timeline, view.metric);
    const start = rangeStart(view.range, today);
    const inRange = timeline.filter((t) => !start || t.workout.date >= start);
    const points: ChartPoint[] = inRange.flatMap((t) => {
      const y = chartValue(t, view.metric, unit);
      if (y === null) return [];
      const bodyweight = exercise.equipment === 'bodyweight';
      const label =
        view.metric === 'best'
          ? formatBestSet({ score: t.bestSet!, kind: t.execution.kind, workoutId: '', date: '', set: t.execution.sets[t.bestSetIndex] }, bodyweight)
          : formatBestTotal({ score: t.total!, kind: t.execution.kind, workoutId: '', date: '' });
      return [{ key: t.execution.id, x: dayNumber(t.workout.date), y, date: t.workout.date, pr: view.metric === 'best' ? t.setPR : t.totalPR, label }];
    });
    const xMin = start ? dayNumber(start) : (points[0]?.x ?? dayNumber(today));
    return { unit, points, xMin, xMax: dayNumber(today) };
  }, [timeline, exercise, view, today]);

  const selectedIndex = chart
    ? (() => {
        const i = chart.points.findIndex((p) => p.key === selectedKey);
        return i >= 0 ? i : chart.points.length - 1;
      })()
    : -1;
  const activeKey = chart?.points[selectedIndex]?.key ?? null;

  // Keep the highlighted session visible in the list below the chart.
  useEffect(() => {
    if (activeKey) listRef.current?.querySelector(`[data-key="${activeKey}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeKey]);

  if (!exercise || !timeline || !chart) return <div class="screen" />;

  const records = allRecords(timeline.map((t) => t.workout)).get(exerciseId);
  const bodyweight = exercise.equipment === 'bodyweight';
  const sessions = [...timeline].reverse();

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title topbar-title-long">{exercise.name.toUpperCase()}</span>
        <button class="topbar-btn" onClick={() => back(paths.history())}>
          BACK
        </button>
      </header>

      {/* Fixed part: records, switches, chart. Only the session list below scrolls. */}
      <section class="history-top">
        {records && (
          <p class="history-records">
            {records.bestSet && (
              <span>
                <TrophyIcon label="Best set" /> {formatBestSet(records.bestSet, bodyweight)}
              </span>
            )}
            {records.bestTotal && (
              <span>
                <CrownIcon label="Best total" /> {formatBestTotal(records.bestTotal)}
              </span>
            )}
          </p>
        )}

        <div class="chart-filters">
          <div class="segmented" role="radiogroup" aria-label="Chart">
            {(['best', 'total'] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={view.metric === m}
                class={view.metric === m ? 'active' : ''}
                onClick={() => setView({ ...view, metric: m })}
              >
                {m === 'best' ? 'BEST SET' : 'VOLUME'}
              </button>
            ))}
          </div>
          <div class="segmented" role="radiogroup" aria-label="Time range">
            {RANGES.map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={view.range === r}
                class={view.range === r ? 'active' : ''}
                onClick={() => setView({ ...view, range: r })}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <ProgressChart
          points={chart.points}
          xMin={chart.xMin}
          xMax={chart.xMax}
          formatY={(v) => formatAxis(v, chart.unit)}
          unitLabel={UNIT_LABEL[chart.unit]}
          icon={view.metric === 'best' ? 'trophy' : 'crown'}
          title={`${view.metric === 'best' ? 'Best set' : 'Volume'} of ${exercise.name}, ${view.range}`}
          selected={selectedIndex}
          onSelect={(i) => setSelectedKey(chart.points[i]?.key ?? null)}
        />
        <h3 class="list-heading">SESSIONS</h3>
      </section>

      <main class="content list sessions" ref={listRef}>
        {sessions.map((t) => (
          <button
            class={t.execution.id === activeKey ? 'list-row session-row selected' : 'list-row session-row'}
            key={t.execution.id}
            data-key={t.execution.id}
            aria-current={t.execution.id === activeKey ? 'true' : undefined}
            onClick={() => navigate(paths.workout(t.workout.id))}
          >
            <span class="list-title">
              {formatDate(t.workout.date)}
              {t.workout.name?.trim() && <span class="session-name"> · {t.workout.name.trim()}</span>}
              {t.setPR && <TrophyIcon label="Best set record" />}
              {t.totalPR && <CrownIcon label="Volume record" />}
            </span>
            <span class="list-sub">{setsSummary(t.execution) || 'NO SETS'}</span>
          </button>
        ))}
      </main>
    </div>
  );
}
