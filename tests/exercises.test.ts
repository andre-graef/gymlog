import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import { EQUIPMENT, EXERCISE_KINDS, MUSCLES } from '../src/model/exercise';

/**
 * Every built-in ID that has ever been released. Workout history refers to these,
 * so they must never disappear. Append new IDs here when adding exercises.
 */
const RELEASED_IDS = [
  'bench-press', 'incline-bench-press', 'dumbbell-bench-press', 'incline-dumbbell-press', 'dumbbell-fly',
  'cable-crossover', 'chest-press-machine', 'push-up',
  'pull-up', 'chin-up', 'lat-pulldown', 'barbell-row', 'one-arm-dumbbell-row', 'seated-cable-row', 't-bar-row',
  'overhead-press', 'dumbbell-shoulder-press', 'shoulder-press-machine', 'lateral-raise', 'rear-delt-fly', 'face-pull',
  'barbell-curl', 'dumbbell-curl', 'hammer-curl', 'preacher-curl', 'cable-curl',
  'triceps-pushdown', 'overhead-triceps-extension', 'skull-crusher', 'close-grip-bench-press', 'dip',
  'wrist-curl', 'reverse-wrist-curl', 'reverse-curl', 'dead-hang',
  'crunch', 'cable-crunch', 'hanging-leg-raise', 'ab-wheel-rollout', 'plank', 'side-plank',
  'deadlift', 'back-extension', 'good-morning',
  'hip-thrust', 'glute-bridge', 'cable-kickback', 'hip-abduction-machine',
  'back-squat', 'front-squat', 'goblet-squat', 'leg-press', 'leg-extension', 'bulgarian-split-squat', 'dumbbell-lunge',
  'romanian-deadlift', 'lying-leg-curl', 'seated-leg-curl', 'nordic-curl',
  'standing-calf-raise', 'seated-calf-raise', 'leg-press-calf-raise',
  'outdoor-run', 'treadmill-run', 'walking', 'cycling', 'stationary-bike', 'rowing-machine', 'elliptical',
  'stair-climber', 'swimming',
  'barbell-shrug', 'dumbbell-shrug', 'upright-row', 'russian-twist', 'cable-woodchopper',
  'lying-leg-raise', 'couch-stretch', 'hip-adduction-machine', 'copenhagen-plank', 'sumo-squat',
  'hamstring-stretch', 'quad-stretch', 'hip-flexor-stretch', 'pigeon-pose', 'chest-doorway-stretch',
  'cross-body-shoulder-stretch', 'childs-pose', 'cat-cow', 'worlds-greatest-stretch',
];

/** Every muscle that has ever been released. Exercises refer to them, so they must never disappear. */
const RELEASED_MUSCLES = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'lower-back', 'glutes', 'quads',
  'hamstrings', 'calves', 'traps', 'obliques', 'hip-flexors', 'adductors',
];

const ids = BUILT_IN_EXERCISES.map((e) => e.id);

describe('built-in exercises', () => {
  it('never removes a released ID', () => {
    const missing = RELEASED_IDS.filter((id) => !ids.includes(id));
    expect(missing).toEqual([]);
  });

  it('never removes a released muscle', () => {
    expect(RELEASED_MUSCLES.filter((m) => !(MUSCLES as readonly string[]).includes(m))).toEqual([]);
  });

  it('lists every muscle as released', () => {
    expect(MUSCLES.filter((m) => !RELEASED_MUSCLES.includes(m)), 'add new muscles to RELEASED_MUSCLES').toEqual([]);
  });

  it('lists every built-in ID as released', () => {
    const unlisted = ids.filter((id) => !RELEASED_IDS.includes(id));
    expect(unlisted, 'add new IDs to RELEASED_IDS').toEqual([]);
  });

  it('has unique IDs and names', () => {
    expect(new Set(ids).size).toBe(ids.length);
    const names = BUILT_IN_EXERCISES.map((e) => e.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it('uses lowercase slug IDs (cannot collide with UUIDs of custom exercises)', () => {
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('uses only known kinds, muscles and equipment', () => {
    for (const e of BUILT_IN_EXERCISES) {
      expect(EXERCISE_KINDS).toContain(e.kind);
      expect(EQUIPMENT).toContain(e.equipment);
      for (const m of [e.primaryMuscle, ...(e.secondaryMuscles ?? [])].filter(Boolean)) expect(MUSCLES).toContain(m);
      expect(e.secondaryMuscles ?? [], `${e.id}: secondary repeats primary`).not.toContain(e.primaryMuscle);
    }
  });

  it('has a primary muscle for every strength and timed exercise', () => {
    for (const e of BUILT_IN_EXERCISES.filter((e) => e.kind !== 'cardio')) {
      expect(e.primaryMuscle, e.id).toBeDefined();
    }
  });

  it('has at least 3 exercises per muscle group', () => {
    for (const m of MUSCLES) {
      const count = BUILT_IN_EXERCISES.filter((e) => e.primaryMuscle === m).length;
      expect(count, m).toBeGreaterThanOrEqual(3);
    }
  });
});
