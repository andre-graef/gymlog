import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { confirmDialog } from '../components/confirm';
import { CrownIcon, TrophyIcon } from '../components/icons';
import { howToUrl } from '../model/how-to';
import { Stepper } from '../components/stepper';
import { workoutPRs } from '../model/records';
import { formatDate } from '../model/dates';
import type { ExerciseDefinition } from '../model/exercise';
import {
  formatDistanceKm,
  formatDuration,
  formatWeight,
  parseDistanceKm,
  parseDuration,
  parseReps,
  parseWeight,
  stepDistance,
  stepDuration,
  stepReps,
  stepWeight,
} from '../model/steps';
import type { CardioSet, Execution, StrengthSet, TimedSet, Workout } from '../model/workout';
import { addSet, moveExecution, removeExecution, removeSet, updateSet } from '../model/workout-ops';
import { back, navigate } from '../router';
import { paths } from '../routes';
import { flushSaves, queueSave } from '../save-queue';

/** Set by the add-exercise screen: open (and scroll to) the newly added exercise. */
export const SCROLL_TO_END_KEY = 'gymlog.scrollToEnd';

/** Remembers the open exercise per workout across reloads and the add-exercise screen. */
const openKey = (workoutId: string) => `gymlog.openExecution.${workoutId}`;

const scrollToCard = (executionId: string) =>
  requestAnimationFrame(() => document.getElementById(`ex-${executionId}`)?.scrollIntoView({ block: 'start' }));

type Change = (w: Workout) => Workout;

export function WorkoutScreen({ id }: { id: string }) {
  const [w, setW] = useState<Workout | null>(null);
  const [exercises, setExercises] = useState<Map<string, ExerciseDefinition>>(new Map());
  const [openId, setOpenId] = useState<string | null>(null);
  /** Other workouts with the same exercises, for PRs. */
  const [others, setOthers] = useState<Workout[]>([]);
  /** Latest workout, updated synchronously so every change is queued for saving immediately. */
  const latest = useRef<Workout | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await flushSaves();
      const [workout, map] = await Promise.all([repo.getWorkout(id), repo.exerciseMap()]);
      if (cancelled) return;
      if (!workout) {
        navigate(paths.home(), { replace: true });
        return;
      }
      setExercises(map);
      latest.current = workout;
      setW(workout);
      setOthers(await repo.workoutsWithExercises(workout.exerciseIds));

      // Which exercise is open: the newly added one, else the one open before, else the first.
      const ids = workout.executions.map((e) => e.id);
      const stored = sessionStorage.getItem(openKey(id));
      let open: string | null;
      if (sessionStorage.getItem(SCROLL_TO_END_KEY)) {
        sessionStorage.removeItem(SCROLL_TO_END_KEY);
        open = ids[ids.length - 1] ?? null;
        if (open) scrollToCard(open);
      } else {
        open = stored && ids.includes(stored) ? stored : (ids[0] ?? null);
      }
      setOpenId(open);
    })();
    return () => {
      cancelled = true;
      void flushSaves();
    };
  }, [id]);


  useEffect(() => {
    if (openId) sessionStorage.setItem(openKey(id), openId);
    else sessionStorage.removeItem(openKey(id));
  }, [openId]);

  /** Tapping a title: open it (others close) or close it if it is already open. */
  const toggle = (executionId: string) => {
    if (openId === executionId) {
      setOpenId(null);
    } else {
      setOpenId(executionId);
      scrollToCard(executionId);
    }
  };

  const change = (fn: Change) => {
    if (!latest.current) return;
    const next = fn(latest.current);
    latest.current = next;
    setW(next);
    queueSave(next);
  };

  // Recalculated on every change, so a PR icon appears as soon as you dial past your best.
  const records = useMemo(() => (w ? workoutPRs(w, others) : null), [w, others]);

  if (!w) return <div class="screen" />;

  async function deleteWorkout() {
    if (!(await confirmDialog('DELETE THIS WORKOUT?', 'DELETE'))) return;
    await flushSaves();
    await repo.deleteWorkout(w!.id);
    back();
  }

  return (
    <div class="screen">
      <header class="topbar">
        <label class="date-picker">
          <span class="topbar-title">{formatDate(w.date)}</span>
          <input
            type="date"
            value={w.date}
            aria-label="Workout date"
            onChange={(e) => {
              const date = (e.currentTarget as HTMLInputElement).value;
              if (date) change((prev) => ({ ...prev, date }));
            }}
          />
        </label>
        <button class="topbar-btn" onClick={() => back()}>
          DONE
        </button>
      </header>

      <main class="content workout">
        <input
          class="workout-name"
          type="text"
          placeholder="WORKOUT NAME (OPTIONAL)"
          aria-label="Workout name"
          maxLength={40}
          value={w.name ?? ''}
          onInput={(e) => {
            const name = (e.currentTarget as HTMLInputElement).value;
            change((prev) => ({ ...prev, name }));
          }}
        />

        {w.executions.length === 0 && <p class="empty">NO EXERCISES YET</p>}

        {w.executions.map((e, i) => (
          <ExecutionCard
            key={e.id}
            execution={e}
            exercise={exercises.get(e.exerciseId)}
            isFirst={i === 0}
            isLast={i === w.executions.length - 1}
            open={e.id === openId}
            onToggle={() => toggle(e.id)}
            pr={records?.prs.get(e.id)}
            change={change}
          />
        ))}

        <section class="note">
          <label for="workout-note">NOTE</label>
          <textarea
            id="workout-note"
            rows={3}
            value={w.note ?? ''}
            onInput={(e) => {
              const note = (e.currentTarget as HTMLTextAreaElement).value;
              change((prev) => ({ ...prev, note }));
            }}
          />
        </section>

        <button class="danger-link" onClick={deleteWorkout}>
          DELETE WORKOUT
        </button>
      </main>

      <footer class="bottombar">
        <button onClick={() => navigate(paths.addExercise(w.id))}>+ ADD EXERCISE</button>
      </footer>
    </div>
  );
}

interface CardProps {
  execution: Execution;
  exercise: ExerciseDefinition | undefined;
  isFirst: boolean;
  isLast: boolean;
  open: boolean;
  onToggle: () => void;
  /** PRs set in this execution: 🏆 on the best set, 👑 for the total. */
  pr?: { setIndex: number; total: boolean };
  change: (fn: Change) => void;
}

function ExecutionCard({ execution: e, exercise, isFirst, isLast, open, onToggle, pr, change }: CardProps) {
  const name = exercise?.name ?? 'Unknown exercise';
  const bodyweight = e.kind === 'strength' && e.sets.length > 0 && e.sets.every((s) => s.bodyweight);

  /** Switches all sets. Back to KG: negative (assisted) weights become 0. */
  const setBodyweight = (on: boolean) =>
    change((w) => {
      let next = w;
      e.sets.forEach((s, i) => {
        const weightKg = on ? (s as StrengthSet).weightKg : Math.max(0, (s as StrengthSet).weightKg);
        next = updateSet<StrengthSet>(next, e.id, i, { bodyweight: on, weightKg });
      });
      return next;
    });

  const remove = async () => {
    if (await confirmDialog(`REMOVE ${name.toUpperCase()} FROM THIS WORKOUT?`, 'REMOVE')) change((w) => removeExecution(w, e.id));
  };

  const title = (
    <button class="exercise-title" aria-expanded={open} onClick={onToggle}>
      <span class="chevron" aria-hidden="true">
        {open ? 'v' : '>'}
      </span>
      <span>
        <h2>
          {name}
          {pr?.total && <CrownIcon label="Volume record" />}
        </h2>
        {open && exercise?.perSide && <p class="hint">PER SIDE</p>}
      </span>
    </button>
  );

  const moveButtons = (
    <>
      <button class="icon-btn" aria-label={`Move ${name} up`} disabled={isFirst} onClick={() => change((w) => moveExecution(w, e.id, -1))}>
        ^
      </button>
      <button class="icon-btn" aria-label={`Move ${name} down`} disabled={isLast} onClick={() => change((w) => moveExecution(w, e.id, 1))}>
        v
      </button>
    </>
  );

  if (!open) {
    return (
      <section class="exercise-card collapsed" id={`ex-${e.id}`}>
        <header class="exercise-head">
          {title}
          <div class="exercise-actions">{moveButtons}</div>
        </header>
      </section>
    );
  }

  return (
    <section class="exercise-card" id={`ex-${e.id}`}>
      <header class="exercise-head">
        {title}
        <div class="exercise-actions">
          {moveButtons}
          <button class="icon-btn" aria-label={`Remove ${name}`} onClick={remove}>
            X
          </button>
          {exercise && (
            <a
              class="icon-btn howto-btn"
              href={howToUrl(exercise.name)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`How to do ${name} (YouTube)`}
            >
              ?
            </a>
          )}
        </div>
      </header>

      {e.kind === 'strength' && (
        <div class="set-head">
          <span />
          <div class="segmented" role="radiogroup" aria-label="Weight type">
            <button role="radio" aria-checked={!bodyweight} class={bodyweight ? '' : 'active'} onClick={() => setBodyweight(false)}>
              KG
            </button>
            <button role="radio" aria-checked={bodyweight} class={bodyweight ? 'active' : ''} onClick={() => setBodyweight(true)}>
              BW
            </button>
          </div>
          <span>REPS</span>
          <span />
        </div>
      )}
      {e.kind === 'cardio' && (
        <div class="set-head">
          <span />
          <span>KM</span>
          <span>TIME</span>
          <span />
        </div>
      )}
      {e.kind === 'timed' && (
        <div class="set-head single">
          <span />
          <span>TIME</span>
          <span />
        </div>
      )}

      {e.sets.map((s, i) => (
        <div class={e.kind === 'timed' ? 'set-row single' : 'set-row'} key={i}>
          <span class="set-no">{pr?.setIndex === i ? <TrophyIcon label={`Set ${i + 1}: best set record`} /> : i + 1}</span>
          {e.kind === 'strength' && <StrengthInputs set={s as StrengthSet} index={i} executionId={e.id} change={change} />}
          {e.kind === 'cardio' && <CardioInputs set={s as CardioSet} index={i} executionId={e.id} change={change} />}
          {e.kind === 'timed' && <TimedInputs set={s as TimedSet} index={i} executionId={e.id} change={change} />}
          <button class="icon-btn" aria-label={`Remove set ${i + 1}`} onClick={() => change((w) => removeSet(w, e.id, i))}>
            X
          </button>
        </div>
      ))}

      {exercise && (
        <button class="add-set" onClick={() => change((w) => addSet(w, e.id, exercise))}>
          + SET
        </button>
      )}
    </section>
  );
}

interface InputsProps<S> {
  set: S;
  index: number;
  executionId: string;
  change: (fn: Change) => void;
}

/** Reads the current set from the latest workout state, so fast repeated steps never use stale values. */
function currentSet<S>(w: Workout, executionId: string, index: number): S | undefined {
  return w.executions.find((x) => x.id === executionId)?.sets[index] as S | undefined;
}

function StrengthInputs({ set, index, executionId, change }: InputsProps<StrengthSet>) {
  const update = (fn: (s: StrengthSet) => Partial<StrengthSet>) =>
    change((w) => {
      const s = currentSet<StrengthSet>(w, executionId, index);
      return s ? updateSet<StrengthSet>(w, executionId, index, fn(s)) : w;
    });
  const weight = formatWeight(set.weightKg);
  return (
    <>
      <Stepper
        label={`Weight set ${index + 1}`}
        display={set.bodyweight && set.weightKg > 0 ? `+${weight}` : weight}
        inputMode="decimal"
        onStep={(n) => update((s) => ({ weightKg: stepWeight(s.weightKg, n, s.bodyweight) }))}
        parse={(t) => parseWeight(t, set.bodyweight)}
        onSet={(v) => update(() => ({ weightKg: v }))}
      />
      <Stepper
        label={`Reps set ${index + 1}`}
        display={String(set.reps)}
        inputMode="numeric"
        onStep={(n) => update((s) => ({ reps: stepReps(s.reps, n) }))}
        parse={parseReps}
        onSet={(v) => update(() => ({ reps: v }))}
      />
    </>
  );
}

function CardioInputs({ set, index, executionId, change }: InputsProps<CardioSet>) {
  const update = (fn: (s: CardioSet) => Partial<CardioSet>) =>
    change((w) => {
      const s = currentSet<CardioSet>(w, executionId, index);
      return s ? updateSet<CardioSet>(w, executionId, index, fn(s)) : w;
    });
  return (
    <>
      <Stepper
        label={`Distance set ${index + 1}`}
        display={formatDistanceKm(set.distanceM)}
        inputMode="decimal"
        onStep={(n) => update((s) => ({ distanceM: stepDistance(s.distanceM, n) }))}
        parse={parseDistanceKm}
        onSet={(v) => update(() => ({ distanceM: v }))}
      />
      <Stepper
        label={`Time set ${index + 1}`}
        display={formatDuration(set.durationS)}
        inputMode="text"
        onStep={(n) => update((s) => ({ durationS: stepDuration(s.durationS, n) }))}
        parse={(t) => parseDuration(t, 'min')}
        onSet={(v) => update(() => ({ durationS: v }))}
      />
    </>
  );
}

function TimedInputs({ set, index, executionId, change }: InputsProps<TimedSet>) {
  const update = (fn: (s: TimedSet) => Partial<TimedSet>) =>
    change((w) => {
      const s = currentSet<TimedSet>(w, executionId, index);
      return s ? updateSet<TimedSet>(w, executionId, index, fn(s)) : w;
    });
  return (
    <Stepper
      label={`Time set ${index + 1}`}
      display={formatDuration(set.durationS)}
      inputMode="text"
      onStep={(n) => update((s) => ({ durationS: stepDuration(s.durationS, n) }))}
      parse={(t) => parseDuration(t, 's')}
      onSet={(v) => update(() => ({ durationS: v }))}
    />
  );
}
