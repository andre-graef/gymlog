import { describe, expect, it } from 'vitest';
import { SPLASH_LINES } from '../src/data/splash-lines';
import { lineAt, nextSplashLine } from '../src/model/splash-line';

describe('splash lines', () => {
  it('has 20 unique, short lines', () => {
    expect(SPLASH_LINES).toHaveLength(20);
    expect(new Set(SPLASH_LINES).size).toBe(20);
    for (const l of SPLASH_LINES) expect(l.length, l).toBeLessThanOrEqual(45);
  });

  it('goes round-robin and starts again after the last line', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const shown = Array.from({ length: 22 }, () => nextSplashLine(storage));
    expect(shown.slice(0, 20)).toEqual([...SPLASH_LINES]);
    expect(shown[20]).toBe(SPLASH_LINES[0]);
    expect(shown[21]).toBe(SPLASH_LINES[1]);
  });

  it('handles odd counter values', () => {
    expect(lineAt(-1)).toBe(SPLASH_LINES[19]);
    expect(lineAt(40)).toBe(SPLASH_LINES[0]);
  });
});
