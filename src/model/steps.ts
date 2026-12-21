// Step sizes and limits for the up/down dial buttons.

export const STEP = {
  weightKg: 0.5,
  reps: 1,
  distanceM: 100,
  durationS: 15,
} as const;

/** Rounds to the nearest 0.5 kg (also cleans floating point noise like 0.30000000000000004). */
export function roundWeight(kg: number): number {
  return Math.round(kg * 2) / 2;
}

/** Bodyweight sets may go negative (assisted, e.g. -20 kg on an assisted pull-up machine). */
export function stepWeight(kg: number, steps: number, bodyweight: boolean): number {
  const next = roundWeight(kg + steps * STEP.weightKg);
  return bodyweight ? next : Math.max(0, next);
}

export function stepReps(reps: number, steps: number): number {
  return Math.max(0, Math.round(reps) + steps * STEP.reps);
}

export function stepDistance(m: number, steps: number): number {
  return Math.max(0, Math.round((m + steps * STEP.distanceM) / STEP.distanceM) * STEP.distanceM);
}

export function stepDuration(s: number, steps: number): number {
  return Math.max(0, Math.round((s + steps * STEP.durationS) / STEP.durationS) * STEP.durationS);
}

/** 90 → "1:30", 3725 → "1:02:05" */
export function formatDuration(totalS: number): string {
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 5200 → "5.2" (km, one decimal) */
export function formatDistanceKm(m: number): string {
  return (m / 1000).toFixed(1);
}

/** 62.5 → "62.5", 60 → "60" */
export function formatWeight(kg: number): string {
  return Number.isInteger(kg) ? String(kg) : kg.toFixed(1);
}

// ---------- Typed input (secondary to the dial buttons) ----------

const toNumber = (text: string): number | null => {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) ? n : null;
};

/** "62,5" or "62.5" → 62.5 (rounded to 0.5). */
export function parseWeight(text: string, bodyweight: boolean): number | null {
  const n = toNumber(text.replace(/^\+/, ''));
  if (n === null) return null;
  return bodyweight ? roundWeight(n) : Math.max(0, roundWeight(n));
}

export function parseReps(text: string): number | null {
  const n = toNumber(text);
  return n === null ? null : Math.max(0, Math.round(n));
}

/** km → meters. */
export function parseDistanceKm(text: string): number | null {
  const n = toNumber(text);
  return n === null ? null : Math.max(0, Math.round(n * 1000));
}

/** "1:30" → 90, "1:02:05" → 3725. A plain number is read as `plainUnit` (seconds or minutes). */
export function parseDuration(text: string, plainUnit: 's' | 'min'): number | null {
  const t = text.trim();
  if (t.includes(':')) {
    const parts = t.split(':').map((p) => Number(p));
    if (parts.length > 3 || parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
    return Math.round(parts.reduce((acc, p) => acc * 60 + p, 0));
  }
  const n = toNumber(t);
  if (n === null) return null;
  return Math.max(0, Math.round(plainUnit === 'min' ? n * 60 : n));
}
