// Create or edit a custom exercise. Unlike workouts, nothing is saved until SAVE is tapped.
import { useEffect, useState } from 'preact/hooks';
import { repo } from '../app-repo';
import { confirmDialog, showDialog } from '../components/confirm';
import { EQUIPMENT, EXERCISE_KINDS, type Equipment, type ExerciseKind, MUSCLES, type Muscle } from '../model/exercise';
import { label } from '../model/labels';
import { addExecution } from '../model/workout-ops';
import type { ExerciseInput } from '../repo';
import { back, navigate } from '../router';
import { type ExerciseFormParams, paths } from '../routes';
import { flushSaves } from '../save-queue';
import { SCROLL_TO_END_KEY } from './workout';

interface Form {
  name: string;
  kind: ExerciseKind;
  primaryMuscle?: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment;
  perSide: boolean;
}

const EMPTY: Form = { name: '', kind: 'strength', secondaryMuscles: [], equipment: 'barbell', perSide: false };

const ERRORS = {
  'name-empty': 'PLEASE ENTER A NAME.',
  'name-taken': 'AN EXERCISE WITH THIS NAME EXISTS ALREADY.',
  'muscle-missing': 'PLEASE CHOOSE A MAIN MUSCLE.',
  'not-found': 'THIS EXERCISE DOES NOT EXIST ANYMORE.',
  'built-in': 'BUILT-IN EXERCISES CANNOT BE EDITED.',
  'in-use': 'KIND AND PER SIDE ARE LOCKED.',
} as const;
type ErrorKey = keyof typeof ERRORS;

function toInput(f: Form): ExerciseInput {
  return {
    name: f.name.trim(),
    kind: f.kind,
    primaryMuscle: f.primaryMuscle,
    secondaryMuscles: f.secondaryMuscles.filter((m) => m !== f.primaryMuscle),
    equipment: f.equipment,
    perSide: f.perSide,
  };
}

export function ExerciseForm({ id, prefillName, addTo, from }: ExerciseFormParams) {
  const [form, setForm] = useState<Form | null>(id || from ? null : { ...EMPTY, name: prefillName ?? '' });
  const [initial, setInitial] = useState<Form | null>(null);
  const [usedIn, setUsedIn] = useState(0);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const source = id ?? from;
    if (!source) {
      setInitial(form);
      return;
    }
    (async () => {
      const e = await repo.getExercise(source);
      if (!e) {
        navigate(paths.exercises(), { replace: true });
        return;
      }
      const f: Form = {
        name: from ? `${e.name} 2` : e.name,
        kind: e.kind,
        primaryMuscle: e.primaryMuscle,
        secondaryMuscles: e.secondaryMuscles ?? [],
        equipment: e.equipment,
        perSide: !!e.perSide,
      };
      setForm(f);
      setInitial(f);
      if (id) setUsedIn(await repo.countWorkoutsUsing(id));
    })();
  }, [id, from]);

  if (!form) return <div class="screen" />;

  const locked = usedIn > 0;
  const set = (changes: Partial<Form>) => {
    setError(null);
    setForm({ ...form, ...changes });
  };

  async function explainLock() {
    const choice = await showDialog({
      message: `USED IN ${usedIn} WORKOUT${usedIn === 1 ? '' : 'S'}. CHANGING KIND OR PER SIDE WOULD MAKE THE LOGGED VALUES WRONG.`,
      buttons: [
        { label: 'OK', value: 'ok', variant: 'secondary' },
        { label: 'CREATE NEW EXERCISE INSTEAD', value: 'new', variant: 'primary' },
      ],
    });
    if (choice === 'new') navigate(paths.newExercise({ from: id }), { replace: true });
  }

  async function cancel() {
    const dirty = JSON.stringify(form) !== JSON.stringify(initial);
    if (dirty && !(await confirmDialog('DISCARD YOUR CHANGES?', 'DISCARD'))) return;
    back(paths.exercises());
  }

  async function save() {
    if (saving) return;
    const input = toInput(form!);
    if (!input.name) {
      setError('name-empty');
      return;
    }
    if (input.kind !== 'cardio' && !input.primaryMuscle) {
      setError('muscle-missing');
      return;
    }
    setSaving(true);
    const result = id ? await repo.updateCustomExercise(id, input) : await repo.createCustomExercise(input);
    if (!result.ok) {
      setSaving(false);
      setError(result.reason);
      return;
    }
    if (addTo) {
      // Created from the exercise picker: add it to the workout and go straight back there.
      await flushSaves();
      const w = await repo.getWorkout(addTo);
      if (w) {
        await repo.saveWorkout(addExecution(w, result.exercise));
        sessionStorage.setItem(SCROLL_TO_END_KEY, '1');
      }
      back(paths.workout(addTo), 2);
      return;
    }
    back(paths.exercises());
  }

  const title = id ? 'EDIT EXERCISE' : 'NEW EXERCISE';

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">{title}</span>
        <button class="topbar-btn" onClick={cancel}>
          CANCEL
        </button>
      </header>

      <main class="content form">
        <label class="field">
          <span class="field-label">NAME</span>
          <input
            class="search"
            type="text"
            maxLength={40}
            value={form.name}
            aria-invalid={error === 'name-empty' || error === 'name-taken'}
            onInput={(e) => set({ name: (e.currentTarget as HTMLInputElement).value })}
          />
        </label>

        <ChipField title="KIND" locked={locked} onLockedTap={explainLock}>
          {EXERCISE_KINDS.map((k) => (
            <Chip
              key={k}
              active={form.kind === k}
              disabled={locked}
              // Barbell is the strength default; it makes no sense for cardio or stretches.
              onClick={() => set({ kind: k, equipment: k !== 'strength' && form.equipment === 'barbell' ? 'none' : form.equipment })}
            >
              {label(k)}
            </Chip>
          ))}
        </ChipField>

        <ChipField title={form.kind === 'cardio' ? 'MAIN MUSCLE (OPTIONAL)' : 'MAIN MUSCLE'}>
          {form.kind === 'cardio' && (
            <Chip active={!form.primaryMuscle} onClick={() => set({ primaryMuscle: undefined })}>
              NONE
            </Chip>
          )}
          {MUSCLES.map((m) => (
            <Chip
              key={m}
              active={form.primaryMuscle === m}
              onClick={() => set({ primaryMuscle: m, secondaryMuscles: form.secondaryMuscles.filter((x) => x !== m) })}
            >
              {label(m)}
            </Chip>
          ))}
        </ChipField>

        <ChipField title="OTHER MUSCLES (OPTIONAL)">
          {MUSCLES.filter((m) => m !== form.primaryMuscle).map((m) => {
            const on = form.secondaryMuscles.includes(m);
            return (
              <Chip
                key={m}
                active={on}
                onClick={() =>
                  set({ secondaryMuscles: on ? form.secondaryMuscles.filter((x) => x !== m) : [...form.secondaryMuscles, m] })
                }
              >
                {label(m)}
              </Chip>
            );
          })}
        </ChipField>

        <ChipField title="EQUIPMENT">
          {EQUIPMENT.map((q) => (
            <Chip key={q} active={form.equipment === q} onClick={() => set({ equipment: q })}>
              {label(q)}
            </Chip>
          ))}
        </ChipField>

        <ChipField title="PER SIDE" hint="WEIGHT PER DUMBBELL / TIME PER SIDE" locked={locked} onLockedTap={explainLock}>
          <Chip active={!form.perSide} disabled={locked} onClick={() => set({ perSide: false })}>
            NO
          </Chip>
          <Chip active={form.perSide} disabled={locked} onClick={() => set({ perSide: true })}>
            YES
          </Chip>
        </ChipField>

        {error && (
          <p class="form-error" role="alert">
            {ERRORS[error]}
          </p>
        )}
      </main>

      <footer class="bottombar">
        <button onClick={save} disabled={saving}>
          {addTo ? 'SAVE + ADD TO WORKOUT' : 'SAVE'}
        </button>
      </footer>
    </div>
  );
}

function ChipField(p: {
  title: string;
  hint?: string;
  locked?: boolean;
  onLockedTap?: () => void;
  children: preact.ComponentChildren;
}) {
  return (
    <fieldset class="field">
      <legend class="field-label">
        {p.title}
        {p.locked && <span class="lock"> [LOCKED]</span>}
      </legend>
      {p.hint && <p class="hint">{p.hint}</p>}
      {/* When locked, a tap anywhere on the chips explains why. */}
      <div class="chip-wrap" onClick={p.locked ? p.onLockedTap : undefined}>
        {p.children}
      </div>
    </fieldset>
  );
}

function Chip(p: { active: boolean; disabled?: boolean; onClick: () => void; children: preact.ComponentChildren }) {
  return (
    <button
      type="button"
      class={p.active ? 'chip active' : 'chip'}
      aria-pressed={p.active}
      aria-disabled={p.disabled}
      onClick={p.disabled ? undefined : p.onClick}
    >
      {p.children}
    </button>
  );
}
