// Local browser database (IndexedDB via Dexie). Will hold workouts later.
import Dexie, { type Table } from 'dexie';

interface SelfTest {
  id: string;
  value: string;
  at: number;
}

class GymLogDB extends Dexie {
  selfTest!: Table<SelfTest, string>;

  constructor() {
    super('gymlog');
    this.version(1).stores({ selfTest: 'id' });
  }
}

export const db = new GymLogDB();

/** Opens the DB, writes a random value and reads it back. Returns "OK" or the failure reason. */
export async function checkLocalDb(): Promise<string> {
  try {
    const value = crypto.randomUUID();
    await db.selfTest.put({ id: 'check', value, at: Date.now() });
    const row = await db.selfTest.get('check');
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
