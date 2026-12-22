import { beforeEach, describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import { GymLogDB } from '../src/db';
import { addExecution } from '../src/model/workout-ops';
import { Repo } from '../src/repo';
import { DATA_FILE, SYNC_SCHEMA_VERSION, type SyncDrive, parseSyncFile, syncNow } from '../src/sync/sync';

const ex = (id: string) => BUILT_IN_EXERCISES.find((e) => e.id === id)!;

/** In-memory Drive with versions, like the real one. */
class FakeDrive implements SyncDrive {
  files = new Map<string, { name: string; content: string; version: number }>();
  /** Runs once before the next version check (to simulate another device writing in between). */
  beforeVersionCheck?: () => unknown;
  private nextId = 1;

  async find(name: string) {
    for (const [id, f] of this.files) if (f.name === name) return { id, version: String(f.version) };
    return null;
  }
  async read(id: string) {
    return this.files.get(id)!.content;
  }
  async version(id: string) {
    return String(this.files.get(id)!.version);
  }
  async create(name: string, content: string) {
    const id = `f${this.nextId++}`;
    this.files.set(id, { name, content, version: 1 });
    return { id, version: '1' };
  }
  async update(id: string, content: string) {
    const f = this.files.get(id)!;
    f.content = content;
    f.version++;
    return { id, version: String(f.version) };
  }
  data() {
    return parseSyncFile([...this.files.values()].find((f) => f.name === DATA_FILE)!.content);
  }
}

let n = 0;
let clock: number;
const device = (id: string) => {
  const db = new GymLogDB(`sync-${id}-${++n}`);
  return { id, db, repo: new Repo(db, id, () => clock++), sync: (drive: SyncDrive) => syncNow(db, drive, { deviceId: id, appVersion: 'test', now: () => clock }) };
};

beforeEach(() => {
  clock = 1_000_000;
});

describe('sync', () => {
  it('uploads on the first sync and creates the file', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout('2026-12-21'), ex('bench-press')));

    expect(await phone.sync(drive)).toMatchObject({ kind: 'ok', uploaded: true, downloaded: 0 });
    const data = drive.data();
    expect(data.schemaVersion).toBe(SYNC_SCHEMA_VERSION);
    expect(data.workouts).toHaveLength(1);
    expect(data.updatedAt).toMatch(/Z$/); // UTC
  });

  it('keeps workouts from both devices (phone offline + tablet)', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    const tablet = device('tablet');

    const monday = await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout('2026-12-21'), ex('bench-press')));
    const tuesday = await tablet.repo.saveWorkout(addExecution(await tablet.repo.createWorkout('2026-12-22'), ex('pull-up')));
    await tablet.sync(drive); // tablet first
    await phone.sync(drive); // phone comes back online later

    expect(drive.data().workouts.map((w) => w.id).sort()).toEqual([monday.id, tuesday.id].sort());
    expect((await phone.repo.listWorkouts()).map((w) => w.id).sort()).toEqual([monday.id, tuesday.id].sort());

    await tablet.sync(drive);
    expect((await tablet.repo.listWorkouts()).map((w) => w.id).sort()).toEqual([monday.id, tuesday.id].sort());
  });

  it('syncs deletions and custom exercises', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    const tablet = device('tablet');

    const w = await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout(), ex('plank')));
    const created = await phone.repo.createCustomExercise({ name: 'Sled Push', kind: 'cardio', equipment: 'other' });
    await phone.sync(drive);
    await tablet.sync(drive);
    expect(await tablet.repo.getWorkout(w.id)).toBeDefined();
    expect((await tablet.repo.listCustomExercises()).map((e) => e.name)).toEqual(['Sled Push']);

    await tablet.repo.deleteWorkout(w.id);
    await tablet.sync(drive);
    await phone.sync(drive);
    expect(await phone.repo.getWorkout(w.id)).toBeUndefined();
    expect(created.ok).toBe(true);
  });

  it('takes the newer edit of the same workout', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    const tablet = device('tablet');
    const w = await phone.repo.saveWorkout(await phone.repo.createWorkout());
    await phone.repo.saveWorkout({ ...w, name: 'x' }); // keep it non-empty
    await phone.sync(drive);
    await tablet.sync(drive);

    const onTablet = (await tablet.repo.getWorkout(w.id))!;
    await tablet.repo.saveWorkout({ ...onTablet, name: 'Leg Day' }); // newer
    await tablet.sync(drive);
    await phone.sync(drive);
    expect((await phone.repo.getWorkout(w.id))?.name).toBe('Leg Day');
  });

  it('does not upload when nothing changed', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout(), ex('plank')));
    await phone.sync(drive);
    expect(await phone.sync(drive)).toMatchObject({ kind: 'ok', uploaded: false, downloaded: 0 });
  });

  it('merges again if another device writes the file during the sync', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    const tablet = device('tablet');
    await tablet.repo.saveWorkout(addExecution(await tablet.repo.createWorkout(), ex('dip')));
    await tablet.sync(drive);
    const mine = await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout(), ex('plank')));
    const late = await tablet.repo.saveWorkout(addExecution(await tablet.repo.createWorkout(), ex('crunch')));

    // Right before the phone uploads, the tablet uploads its new workout.
    let sneaked = false;
    drive.beforeVersionCheck = () => {
      sneaked = true;
      return tablet.sync(drive);
    };
    const realVersion = drive.version.bind(drive);
    drive.version = async (id) => {
      const hook = drive.beforeVersionCheck;
      drive.beforeVersionCheck = undefined;
      await hook?.();
      return realVersion(id);
    };

    expect(await phone.sync(drive)).toMatchObject({ kind: 'ok', uploaded: true });
    expect(sneaked).toBe(true);
    expect(drive.data().workouts.map((w) => w.id)).toEqual(expect.arrayContaining([mine.id, late.id]));
  });

  it('never writes data from a newer app version', async () => {
    const drive = new FakeDrive();
    const content = JSON.stringify({ format: 'gymlog-sync', schemaVersion: SYNC_SCHEMA_VERSION + 1, somethingNew: [] });
    await drive.create(DATA_FILE, content);
    const phone = device('phone');
    await phone.repo.saveWorkout(addExecution(await phone.repo.createWorkout(), ex('plank')));

    expect(await phone.sync(drive)).toEqual({ kind: 'update-needed' });
    expect([...drive.files.values()][0].content).toBe(content); // untouched
  });

  it('does not overwrite a local edit made while the sync runs', async () => {
    const drive = new FakeDrive();
    const phone = device('phone');
    const tablet = device('tablet');
    const w = await phone.repo.saveWorkout({ ...(await phone.repo.createWorkout()), name: 'Old' });
    await phone.sync(drive);
    await tablet.sync(drive);
    await tablet.repo.saveWorkout({ ...(await tablet.repo.getWorkout(w.id))!, name: 'From tablet' });
    await tablet.sync(drive);

    // The sync reads the phone's data, then the user types before the sync saves the merge.
    const realToArray = phone.db.workouts.toArray.bind(phone.db.workouts);
    phone.db.workouts.toArray = (async () => {
      const snapshot = await realToArray();
      clock += 1000;
      await phone.repo.saveWorkout({ ...(await phone.repo.getWorkout(w.id))!, name: 'Typed meanwhile' });
      return snapshot; // stale: still says "Old"
    }) as typeof phone.db.workouts.toArray;

    await phone.sync(drive);
    expect((await phone.repo.getWorkout(w.id))?.name).toBe('Typed meanwhile');
  });

  it('rejects files that are not GymLog data', () => {
    expect(() => parseSyncFile('{"hello":1}')).toThrow('not a GymLog data file');
    expect(() => parseSyncFile(JSON.stringify({ format: 'gymlog-sync', schemaVersion: 1 }))).toThrow('damaged');
  });
});
