// Local browser database (IndexedDB via Dexie).
// Rules for changing the schema: see docs/data-rules.md.
import Dexie, { type Table } from 'dexie';
import type { CustomExercise, Workout } from './model/workout';

interface SelfTest {
  id: string;
  value: string;
  at: number;
}

export interface SchemaVersion {
  version: number;
  /** Dexie store definitions: primary key first, then indexed fields only. */
  stores: Record<string, string | null>;
  /** Optional data migration from the previous version. */
  upgrade?: (tx: import('dexie').Transaction) => Promise<void> | void;
}

/**
 * Append-only list of schema versions. NEVER edit or remove a released entry;
 * add a new version instead. tests/db-schema.test.ts guards this.
 */
export const SCHEMA: SchemaVersion[] = [
  { version: 1, stores: { selfTest: 'id' } },
  {
    version: 2,
    stores: {
      // [date+createdAt]: list newest first, several per day. *exerciseIds: multi-entry, "workouts containing X".
      workouts: 'id, [date+createdAt], updatedAt, *exerciseIds',
      exercises: 'id, updatedAt',
    },
  },
];

export class GymLogDB extends Dexie {
  selfTest!: Table<SelfTest, string>;
  workouts!: Table<Workout, string>;
  /** Custom exercises only. Built-ins live in src/data/exercises.ts. */
  exercises!: Table<CustomExercise, string>;

  constructor(name = 'gymlog') {
    super(name);
    for (const v of SCHEMA) {
      const def = this.version(v.version).stores(v.stores);
      if (v.upgrade) def.upgrade(v.upgrade);
    }
  }
}

export const db = new GymLogDB();

const RELOAD_KEY = 'gymlog.dbReload';

/**
 * Keeps old and new app code from fighting over the database:
 * - A newer app version upgrades the DB while this one is open → reload to get the new code.
 * - This code is older than the DB on disk (VersionError) → reload once to get the new code.
 */
export function setupDbGuards(): void {
  db.on('versionchange', () => {
    db.close();
    location.reload();
    return false;
  });
  db.open()
    .then(() => sessionStorage.removeItem(RELOAD_KEY))
    .catch((e: unknown) => {
      if (e instanceof Error && e.name === 'VersionError' && !sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        location.reload();
      }
    });
}

/** Writes a random value and reads it back. Returns "OK" or the failure reason. */
export async function checkLocalDb(database: GymLogDB = db): Promise<string> {
  try {
    const value = crypto.randomUUID();
    await database.selfTest.put({ id: 'check', value, at: Date.now() });
    const row = await database.selfTest.get('check');
    return row?.value === value ? 'OK' : 'FAILED (read value does not match)';
  } catch (e) {
    return `FAILED (${e instanceof Error ? e.message : String(e)})`;
  }
}

/** Asks the browser not to evict our data when storage runs low. */
export async function checkPersistentStorage(): Promise<string> {
  if (!navigator.storage?.persist) return 'not supported';
  try {
    const granted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    return granted ? 'granted' : 'not granted';
  } catch {
    return 'not supported';
  }
}
