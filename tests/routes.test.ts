import { describe, expect, it } from 'vitest';
import { parseRoute, paths } from '../src/routes';

describe('routes', () => {
  it('parses every screen', () => {
    expect(parseRoute('')).toEqual({ name: 'home' });
    expect(parseRoute('#/')).toEqual({ name: 'home' });
    expect(parseRoute('#/workout/abc')).toEqual({ name: 'workout', id: 'abc' });
    expect(parseRoute('#/workout/abc/add')).toEqual({ name: 'add-exercise', workoutId: 'abc' });
    expect(parseRoute('#/info')).toEqual({ name: 'info' });
  });

  it('falls back to home for unknown or OAuth hashes', () => {
    expect(parseRoute('#/nope')).toEqual({ name: 'home' });
    expect(parseRoute('#access_token=x&state=y')).toEqual({ name: 'home' });
  });

  it('round-trips paths', () => {
    expect(parseRoute(`#${paths.workout('w1')}`)).toEqual({ name: 'workout', id: 'w1' });
    expect(parseRoute(`#${paths.addExercise('w1')}`)).toEqual({ name: 'add-exercise', workoutId: 'w1' });
  });
});
