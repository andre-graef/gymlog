import type { SyncStatus } from './scheduler';

/** Short texts for sync problems (splash, info, home badge). */
export const SYNC_PROBLEMS: Partial<Record<SyncStatus, string>> = {
  offline: 'OFFLINE - SYNCS WHEN YOU ARE BACK ONLINE',
  'login-needed': 'LOGIN EXPIRED - PLEASE LOG IN AGAIN',
  'update-needed': 'DRIVE HAS DATA FROM A NEWER APP VERSION - CLOSE AND REOPEN THE APP',
};

/** Badge text on Home. */
export const SYNC_BADGE: Record<SyncStatus, string> = {
  idle: '',
  syncing: 'SYNCING',
  ok: 'SYNCED',
  offline: 'OFFLINE',
  'login-needed': 'LOGIN',
  'update-needed': 'UPDATE',
  error: 'SYNC ERROR',
};
