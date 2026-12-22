// Personal records (PRs). Calculated from the workouts, never stored, so editing or deleting
// an old workout updates them automatically.
//
//   🏆 best set:   strength [weight, reps] · cardio [distance, time] · timed [time]
//   👑 best total: strength [Σ weight×reps, Σ reps] · cardio [Σ distance, Σ time] · timed [Σ time]
//
// Scores are compared value by value: the first decides, the next one breaks a tie.
// So pure bodyweight sets (+0 kg) are ranked by reps. A PR must BEAT the earlier best (ties don't count);
// the first time an exercise is done counts as a PR.
import { formatDistanceKm, formatDuration, formatWeight } from './steps';
import type { CardioSet, Execution, StrengthSet, TimedSet, Workout } from './workout';

export type Score = number[];

export function compareScores(a: Score, b: Score): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const isZero = (s: Score) => s.every((v) => v === 0);

/** Score of one set, or null for an empty set (0 reps, 0 km and 0:00 ...). */
export function setScore(kind: Execution['kind'], set: StrengthSet | CardioSet | TimedSet): Score | null {
  const score =
    kind === 'strength'
      ? [(set as StrengthSet).weightKg, (set as StrengthSet).reps]
      : kind === 'cardio'
        ? [(set as CardioSet).distanceM, (set as CardioSet).durationS]
        : [(set as TimedSet).durationS];
  // A strength set with 0 reps did not happen, whatever the weight.
  if (kind === 'strength' && (set as StrengthSet).reps === 0) return null;
  return isZero(score) ? null : score;
}

/** Score of all sets of one execution together, or null if nothing was done. */
export function totalScore(e: Execution): Score | null {
  let score: Score;
  if (e.kind === 'strength') {
    const sets = e.sets.filter((s) => s.reps > 0);
    score = [sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0), sets.reduce((sum, s) => sum + s.reps, 0)];
  } else if (e.kind === 'cardio') {
    score = [e.sets.reduce((sum, s) => sum + s.distanceM, 0), e.sets.reduce((sum, s) => sum + s.durationS, 0)];
  } else {
    score = [e.sets.reduce((sum, s) => sum + s.durationS, 0)];
  }
  return isZero(score) ? null : score;
}

/** Index of the best set of an execution (first one if several are equal), or -1. */
export function bestSetIndex(e: Execution): number {
  let best = -1;
  let bestScore: Score | null = null;
  e.sets.forEach((s, i) => {
    const score = setScore(e.kind, s);
    if (score && (!bestScore || compareScores(score, bestScore) > 0)) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

/** Chronological order of workouts: date, then creation time. */
export const chronological = (a: Workout, b: Workout) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

export interface RecordEntry {
  score: Score;
  kind: Execution['kind'];
  workoutId: string;
  date: string;
  /** Best set: the set itself. */
  set?: StrengthSet | CardioSet | TimedSet;
}

export interface ExerciseRecords {
  bestSet?: RecordEntry;
  bestTotal?: RecordEntry;
}

/** Updates `records` with one execution. Returns which PRs it set. */
function apply(records: Map<string, ExerciseRecords>, w: Workout, e: Execution): { setIndex: number; total: boolean } {
  const current = records.get(e.exerciseId) ?? {};
  const result = { setIndex: -1, total: false };

  const i = bestSetIndex(e);
  if (i >= 0) {
    const score = setScore(e.kind, e.sets[i])!;
    if (!current.bestSet || compareScores(score, current.bestSet.score) > 0) {
      current.bestSet = { score, kind: e.kind, workoutId: w.id, date: w.date, set: e.sets[i] };
      result.setIndex = i;
    }
  }
  const total = totalScore(e);
  if (total && (!current.bestTotal || compareScores(total, current.bestTotal.score) > 0)) {
    current.bestTotal = { score: total, kind: e.kind, workoutId: w.id, date: w.date };
    result.total = true;
  }
  records.set(e.exerciseId, current);
  return result;
}

/** All-time records per exercise. */
export function allRecords(workouts: Workout[]): Map<string, ExerciseRecords> {
  const records = new Map<string, ExerciseRecords>();
  for (const w of [...workouts].sort(chronological)) for (const e of w.executions) apply(records, w, e);
  return records;
}

export interface WorkoutPRs {
  /** Records before this workout: the numbers to beat. */
  before: Map<string, ExerciseRecords>;
  /** Per execution ID: index of the set that is a 🏆 PR (-1 = none), and whether the total is a 👑 PR. */
  prs: Map<string, { setIndex: number; total: boolean }>;
}

/** PRs set in `workout`, compared with all workouts before it (by date, then creation time). */
export function workoutPRs(workout: Workout, others: Workout[]): WorkoutPRs {
  const earlier = others.filter((o) => o.id !== workout.id && chronological(o, workout) < 0);
  const records = allRecords(earlier);
  const before = new Map([...records].map(([k, v]) => [k, { ...v }]));
  const prs = new Map<string, { setIndex: number; total: boolean }>();
  // The same exercise twice in one workout: the second compares with the first, too.
  for (const e of workout.executions) prs.set(e.id, apply(records, workout, e));
  return { before, prs };
}

export interface TimelineEntry {
  workout: Workout;
  execution: Execution;
  /** Index of the best set in this execution, -1 if none. */
  bestSetIndex: number;
  bestSet: Score | null;
  total: Score | null;
  /** 🏆 earned here. */
  setPR: boolean;
  /** 👑 earned here. */
  totalPR: boolean;
}

/** Every execution of one exercise, oldest first, with its values and the PRs it earned. */
export function exerciseTimeline(exerciseId: string, workouts: Workout[]): TimelineEntry[] {
  const records = new Map<string, ExerciseRecords>();
  const out: TimelineEntry[] = [];
  for (const w of workouts.filter((x) => x.exerciseIds.includes(exerciseId)).sort(chronological)) {
    for (const e of w.executions) {
      if (e.exerciseId !== exerciseId) continue;
      const i = bestSetIndex(e);
      const pr = apply(records, w, e);
      out.push({
        workout: w,
        execution: e,
        bestSetIndex: i,
        bestSet: i >= 0 ? setScore(e.kind, e.sets[i]) : null,
        total: totalScore(e),
        setPR: pr.setIndex >= 0,
        totalPR: pr.total,
      });
    }
  }
  return out;
}

// ---------- Formatting ----------

const thousands = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function formatBestSet(r: RecordEntry, bodyweight: boolean): string {
  if (r.kind === 'strength') {
    const s = r.set as StrengthSet;
    const w = s.bodyweight || bodyweight ? (s.weightKg === 0 ? 'BW' : `BW${s.weightKg > 0 ? '+' : ''}${formatWeight(s.weightKg)}`) : `${formatWeight(s.weightKg)} KG`;
    return `${w} × ${s.reps}`;
  }
  if (r.kind === 'cardio') {
    const s = r.set as CardioSet;
    return s.distanceM > 0 ? `${formatDistanceKm(s.distanceM)} KM` : formatDuration(s.durationS);
  }
  return formatDuration((r.set as TimedSet).durationS);
}

export function formatBestTotal(r: RecordEntry): string {
  const [a, b] = r.score;
  if (r.kind === 'strength') return a > 0 ? `${thousands(a)} KG` : `${b} REPS`;
  if (r.kind === 'cardio') return a > 0 ? `${formatDistanceKm(a)} KM` : formatDuration(b);
  return formatDuration(a);
}
