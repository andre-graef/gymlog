import { describe, expect, it } from 'vitest';
import { formatDate, localDate } from '../src/model/dates';

describe('dates', () => {
  it('uses the local date, not UTC', () => {
    expect(localDate(new Date(2026, 11, 21, 0, 30).getTime())).toBe('2026-12-21');
  });

  it('formats for lists', () => {
    expect(formatDate('2026-12-21', '2026-12-21')).toBe('TODAY');
    expect(formatDate('2026-12-18', '2026-12-21')).toBe('FRI 18 DEC');
    expect(formatDate('2025-03-03', '2026-12-21')).toBe('MON 3 MAR 2025');
  });
});
