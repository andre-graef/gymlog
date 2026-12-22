// When and how the app syncs: at start, on Home (e.g. after DONE), when the phone comes back online.
// Never redirects to Google by itself: an expired login only marks the state "login needed"
// (a reload in the middle of a workout must never happen). The app start handles re-login.
import { useEffect, useState } from 'preact/hooks';
import { clearToken, getToken } from '../auth';
import { db } from '../db';
import { getDeviceId } from '../device-id';
import {
  AuthError,
  createJsonFile,
  deleteFile,
  fileVersion,
  findFile,
  readTextFile,
  updateJsonFile,
} from '../drive';
import { flushSaves } from '../save-queue';
import { type SyncDrive, syncNow } from './sync';

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'offline' | 'login-needed' | 'update-needed' | 'error';

export interface SyncState {
  status: SyncStatus;
  /** Last successful sync (ms, UTC epoch). */
  lastSyncAt?: number;
  message?: string;
}

const LAST_KEY = 'gymlog.lastSyncAt';
const OLD_TEST_FILE = 'gymlog-test.txt';
const OLD_TEST_FILE_GONE_KEY = 'gymlog.testFileRemoved';

let state: SyncState = { status: 'idle', lastSyncAt: Number(localStorage.getItem(LAST_KEY)) || undefined };
const stateListeners = new Set<() => void>();
const dataListeners = new Set<() => void>();

function set(next: Partial<SyncState>) {
  state = { ...state, ...next };
  stateListeners.forEach((l) => l());
}

export const getSyncState = () => state;

export function useSyncState(): SyncState {
  const [s, setS] = useState(state);
  useEffect(() => {
    const l = () => setS(state);
    stateListeners.add(l);
    return () => {
      stateListeners.delete(l);
    };
  }, []);
  return s;
}

/** Called when a sync brought new data from Drive, so screens can reload. */
export function onSyncedData(listener: () => void): () => void {
  dataListeners.add(listener);
  return () => {
    dataListeners.delete(listener);
  };
}

function driveFor(token: string): SyncDrive {
  return {
    find: (name) => findFile(token, name),
    read: (id) => readTextFile(token, id),
    version: (id) => fileVersion(token, id),
    create: (name, content) => createJsonFile(token, name, content),
    update: (id, content) => updateJsonFile(token, id, content),
  };
}

let running: Promise<SyncState> | null = null;
let again = false;

/**
 * Starts a sync (or joins the running one). `ifOlderThanMs`: skip if the last successful
 * sync is more recent, e.g. Home right after the start-up sync.
 */
export function requestSync(opts: { ifOlderThanMs?: number } = {}): Promise<SyncState> {
  if (opts.ifOlderThanMs && state.status === 'ok' && state.lastSyncAt && Date.now() - state.lastSyncAt < opts.ifOlderThanMs) {
    return Promise.resolve(state);
  }
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await runOnce();
    } while (again);
    running = null;
    return state;
  })();
  return running;
}

async function runOnce(): Promise<void> {
  const token = getToken();
  if (!token) return set({ status: 'login-needed' });
  if (!navigator.onLine) return set({ status: 'offline' });

  set({ status: 'syncing', message: undefined });
  try {
    await flushSaves();
    const result = await syncNow(db, driveFor(token), { deviceId: getDeviceId(), appVersion: __APP_VERSION__ });
    if (result.kind === 'update-needed') return set({ status: 'update-needed' });
    localStorage.setItem(LAST_KEY, String(result.at));
    set({ status: 'ok', lastSyncAt: result.at });
    if (result.downloaded > 0) dataListeners.forEach((l) => l());
    void removeOldTestFile(token);
  } catch (e) {
    if (e instanceof AuthError) {
      clearToken();
      return set({ status: 'login-needed' });
    }
    // fetch() throws TypeError when there is no connection.
    if (e instanceof TypeError) return set({ status: 'offline' });
    set({ status: 'error', message: e instanceof Error ? e.message : String(e) });
  }
}

/** The MVP wrote gymlog-test.txt; it is not needed anymore. Best effort, once. */
async function removeOldTestFile(token: string) {
  if (localStorage.getItem(OLD_TEST_FILE_GONE_KEY)) return;
  try {
    const old = await findFile(token, OLD_TEST_FILE);
    if (old) await deleteFile(token, old.id);
    localStorage.setItem(OLD_TEST_FILE_GONE_KEY, '1');
  } catch {
    // try again next time
  }
}

window.addEventListener('online', () => void requestSync());
