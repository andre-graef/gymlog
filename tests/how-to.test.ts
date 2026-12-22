import { describe, expect, it } from 'vitest';
import { howToUrl } from '../src/model/how-to';

describe('how-to link', () => {
  it('builds a YouTube search for the exercise name', () => {
    expect(howToUrl('Romanian Deadlift')).toBe(
      'https://www.youtube.com/results?search_query=Romanian+Deadlift+exercise+proper+form',
    );
  });

  it('encodes special characters', () => {
    expect(howToUrl("Child's Pose & Co")).toContain("Child's+Pose+%26+Co+exercise");
  });
});
