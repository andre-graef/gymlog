// Drive sync: download → merge per record → save locally → upload (if Drive is outdated).
// Before uploading, Drive's own file version is checked; if another device changed the file
// in between, the whole round is repeated.
import type { GymLogDB } from '../db';
import type { CustomExercise, Workout } from '../model/workout';
import { mergeRecords, winner } from './merge';

export const DATA_FILE = 'gymlog-data.json';

/** Version of the file format. Increase on incompatible changes (see docs/data-rules.md). */
export const SYNC_SCHEMA_VERSION = 1;

export interface SyncFile {
  format: 'gymlog-sync';
  schemaVersion: number;
  appVersion: string;
  /** UTC, ISO 8601. Information only; conflicts are detected with Drive's file version. */
  updatedAt: string;
  deviceId: string;
  workouts: Workout[];
  exercises: CustomExercise[];
}

/** What the sync needs from Drive. Abstracted so tests can use an in-memory Drive. */
export interface SyncDrive {
  find(name: string): Promise<{ id: string; version: string } | null>;
  read(id: string): Promise<string>;
  version(id: string): Promise<string>;
  create(name: string, content: string): Promise<{ id: string; version: string }>;
  update(id: string, content: string): Promise<{ id: string; version: string }>;
}

export type SyncResult =
  | { kind: 'ok'; at: number; downloaded: number; uploaded: boolean }
  /** Drive has data from a newer app version: this app must not write it. */
  | { kind: 'update-needed' };

export class SyncConflictError extends Error {}

const MAX_ROUNDS = 3;

export async function syncNow(
  db: GymLogDB,
  drive: SyncDrive,
  opts: { deviceId: string; appVersion: string; now?: () => number },
): Promise<SyncResult> {
  const now = opts.now ?? Date.now;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    // 1. Download
    const file = await drive.find(DATA_FILE);
    const remote = file ? parseSyncFile(await drive.read(file.id)) : null;
    if (remote && remote.schemaVersion > SYNC_SCHEMA_VERSION) return { kind: 'update-needed' };

    // 2. Merge (local includes deleted records: deletions must travel too)
    const [localWorkouts, localExercises] = await Promise.all([db.workouts.toArray(), db.exercises.toArray()]);
    const w = mergeRecords(localWorkouts, remote?.workouts ?? []);
    const e = mergeRecords(localExercises, remote?.exercises ?? []);

    // 3. Save locally. Re-check inside the transaction: if the user edited a record
    //    meanwhile, the local edit is newer and must not be overwritten.
    await db.transaction('rw', db.workouts, db.exercises, async () => {
      for (const r of w.toLocal) {
        const current = await db.workouts.get(r.id);
        if (!current || winner(current, r) === r) await db.workouts.put(r);
      }
      for (const r of e.toLocal) {
        const current = await db.exercises.get(r.id);
        if (!current || winner(current, r) === r) await db.exercises.put(r);
      }
    });
    const downloaded = w.toLocal.length + e.toLocal.length;

    // 4. Upload if Drive is missing something
    if (file && !w.remoteOutdated && !e.remoteOutdated) return { kind: 'ok', at: now(), downloaded, uploaded: false };

    const content = JSON.stringify({
      format: 'gymlog-sync',
      schemaVersion: SYNC_SCHEMA_VERSION,
      appVersion: opts.appVersion,
      updatedAt: new Date(now()).toISOString(),
      deviceId: opts.deviceId,
      workouts: w.merged,
      exercises: e.merged,
    } satisfies SyncFile);

    if (!file) {
      await drive.create(DATA_FILE, content);
      return { kind: 'ok', at: now(), downloaded, uploaded: true };
    }
    if ((await drive.version(file.id)) !== file.version) continue; // changed by another device: merge again
    await drive.update(file.id, content);
    return { kind: 'ok', at: now(), downloaded, uploaded: true };
  }
  throw new SyncConflictError('Drive file kept changing during sync. Try again.');
}

export function parseSyncFile(text: string): SyncFile {
  const data = JSON.parse(text) as Partial<SyncFile>;
  if (data.format !== 'gymlog-sync' || typeof data.schemaVersion !== 'number') {
    throw new Error('Drive file is not a GymLog data file');
  }
  // A future format may look different: only check it once we know we can read it.
  if (data.schemaVersion <= SYNC_SCHEMA_VERSION && (!Array.isArray(data.workouts) || !Array.isArray(data.exercises))) {
    throw new Error('Drive file is damaged');
  }
  return data as SyncFile;
}
