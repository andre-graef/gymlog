import { describe, expect, it } from 'vitest';
import {
  formatDistanceKm,
  formatDuration,
  formatWeight,
  roundWeight,
  stepDistance,
  stepDuration,
  stepReps,
  stepWeight,
} from '../src/model/steps';

describe('weight', () => {
  it('steps in 0.5 kg', () => {
    expect(stepWeight(60, 1, false)).toBe(60.5);
    expect(stepWeight(60, -3, false)).toBe(58.5);
    expect(stepWeight(60, 10, false)).toBe(65);
  });

  it('never goes below 0 for normal sets', () => {
    expect(stepWeight(0, -1, false)).toBe(0);
  });

  it('may go negative for bodyweight (assisted)', () => {
    expect(stepWeight(0, -2, true)).toBe(-1);
  });

  it('removes floating point noise', () => {
    expect(roundWeight(0.1 + 0.2)).toBe(0.5);
    expect(stepWeight(0.30000000000000004, 1, false)).toBe(1);
  });
});

describe('reps, distance, duration', () => {
  it('reps step by 1, min 0', () => {
    expect(stepReps(8, 1)).toBe(9);
    expect(stepReps(0, -1)).toBe(0);
  });

  it('distance steps by 100 m, min 0', () => {
    expect(stepDistance(5000, 1)).toBe(5100);
    expect(stepDistance(50, -1)).toBe(0);
  });

  it('duration steps by 15 s, min 0', () => {
    expect(stepDuration(60, 1)).toBe(75);
    expect(stepDuration(10, -1)).toBe(0);
  });
});

describe('formatting', () => {
  it('formats duration', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(90)).toBe('1:30');
    expect(formatDuration(3725)).toBe('1:02:05');
  });

  it('formats distance in km', () => {
    expect(formatDistanceKm(5200)).toBe('5.2');
    expect(formatDistanceKm(0)).toBe('0.0');
  });

  it('formats weight', () => {
    expect(formatWeight(60)).toBe('60');
    expect(formatWeight(62.5)).toBe('62.5');
    expect(formatWeight(-10)).toBe('-10');
  });
});
