import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { GymLogDB, SCHEMA, checkLocalDb } from '../src/db';

/**
 * Frozen copy of every RELEASED schema version (= deployed to main).
 * When you add a schema version: append it here as well. Never edit existing entries —
 * phones in the wild already have these databases.
 */
const RELEASED: { version: number; stores: Record<string, string | null> }[] = [
  { version: 1, stores: { selfTest: 'id' } },
  {
    version: 2,
    stores: { workouts: 'id, [date+createdAt], updatedAt, *exerciseIds', exercises: 'id, updatedAt' },
  },
];

let dbCounter = 0;
const freshName = () => `test-db-${++dbCounter}`;

describe('schema history', () => {
  it('keeps every released version unchanged', () => {
    for (const released of RELEASED) {
      const current = SCHEMA.find((v) => v.version === released.version);
      expect(current, `schema version ${released.version} was removed`).toBeDefined();
      expect(current!.stores, `schema version ${released.version} was modified`).toEqual(released.stores);
    }
  });

  it('has strictly increasing versions', () => {
    const versions = SCHEMA.map((v) => v.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
  });
});

describe('migrations', () => {
  // For each released version: create a DB exactly as that version did, put data in,
  // then open it with the current code and make sure it opens and the data survived.
  // When a migration changes data, add a specific test that checks the transformed records.
  for (const released of RELEASED) {
    it(`upgrades a v${released.version} database to the current schema`, async () => {
      const name = freshName();
      const old = new Dexie(name);
      for (const v of RELEASED.filter((r) => r.version <= released.version)) old.version(v.version).stores(v.stores);
      await old.open();
      if (old.tables.some((t) => t.name === 'selfTest')) {
        await old.table('selfTest').put({ id: 'check', value: 'from-old-version', at: 1 });
      }
      old.close();

      const current = new GymLogDB(name);
      await current.open();
      expect(current.verno).toBe(SCHEMA[SCHEMA.length - 1].version);
      const row = await current.selfTest.get('check');
      expect(row?.value).toBe('from-old-version');
      current.close();
    });
  }
});

describe('checkLocalDb', () => {
  it('reports OK when the DB is writable and readable', async () => {
    const database = new GymLogDB(freshName());
    expect(await checkLocalDb(database)).toBe('OK');
    database.close();
  });
});
