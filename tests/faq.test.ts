import { describe, expect, it } from 'vitest';
import { FAQ } from '../src/data/faq';

describe('help / FAQ', () => {
  it('has unique IDs and non-empty questions and answers', () => {
    expect(new Set(FAQ.map((f) => f.id)).size).toBe(FAQ.length);
    for (const f of FAQ) {
      expect(f.question.trim(), f.id).not.toBe('');
      expect(f.answer.length, f.id).toBeGreaterThan(0);
    }
  });

  it('only uses known icon placeholders', () => {
    for (const f of FAQ) for (const p of f.answer) for (const m of p.matchAll(/\{(\w+)\}/g)) {
      expect(['trophy', 'crown', 'person'], `${f.id}: {${m[1]}}`).toContain(m[1]);
    }
  });
});
