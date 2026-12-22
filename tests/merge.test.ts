import { describe, expect, it } from 'vitest';
import { mergeRecords, winner } from '../src/sync/merge';

const rec = (id: string, updatedAt: number, deviceId = 'a', extra: object = {}) => ({ id, updatedAt, deviceId, createdAt: 0, ...extra });

describe('winner', () => {
  it('newer updatedAt wins, tie → higher deviceId', () => {
    expect(winner(rec('x', 1), rec('x', 2)).updatedAt).toBe(2);
    expect(winner(rec('x', 5, 'a'), rec('x', 5, 'b')).deviceId).toBe('b');
  });
});

describe('mergeRecords', () => {
  it('keeps records from both sides (phone offline + tablet example)', () => {
    const monday = rec('mon', 10, 'phone');
    const tuesday = rec('tue', 20, 'tablet');
    const r = mergeRecords([monday], [tuesday]);
    expect(r.merged.map((x) => x.id).sort()).toEqual(['mon', 'tue']);
    expect(r.toLocal).toEqual([tuesday]);
    expect(r.remoteOutdated).toBe(true);
  });

  it('takes the newer version of the same record', () => {
    const r1 = mergeRecords([rec('w', 10)], [rec('w', 20, 'b')]);
    expect(r1.merged[0].updatedAt).toBe(20);
    expect(r1.toLocal).toHaveLength(1);
    expect(r1.remoteOutdated).toBe(false);

    const r2 = mergeRecords([rec('w', 30)], [rec('w', 20, 'b')]);
    expect(r2.merged[0].updatedAt).toBe(30);
    expect(r2.toLocal).toHaveLength(0);
    expect(r2.remoteOutdated).toBe(true);
  });

  it('lets a newer deletion win over an older edit', () => {
    const deleted = rec('w', 30, 'b', { deletedAt: 30 });
    const r = mergeRecords([rec('w', 20)], [deleted]);
    expect(r.merged[0]).toEqual(deleted);
    expect(r.toLocal).toEqual([deleted]);
  });

  it('does nothing when both sides are equal', () => {
    const r = mergeRecords([rec('w', 10), rec('v', 5)], [rec('w', 10), rec('v', 5)]);
    expect(r.toLocal).toEqual([]);
    expect(r.remoteOutdated).toBe(false);
  });

  it('never drops unknown fields (written by a newer app version)', () => {
    const remote = rec('w', 20, 'b', { futureField: { x: 1 } });
    expect(mergeRecords([rec('w', 10)], [remote]).merged[0]).toHaveProperty('futureField', { x: 1 });
  });
});
