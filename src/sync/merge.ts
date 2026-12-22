// Merging local and Drive data record by record. Pure functions.
// Rules (docs/data-rules.md): newer updatedAt wins, tie → higher deviceId; deletions are records
// too (deletedAt), so they win like any other change; whole records are kept, so fields a newer
// app version added are never dropped.
import type { SyncMeta } from '../model/workout';

type Rec = SyncMeta & { id: string };

/** The record that wins, `a` or `b`. */
export function winner<T extends Rec>(a: T, b: T): T {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return a.deviceId >= b.deviceId ? a : b;
}

const same = (a: Rec, b: Rec) => a.updatedAt === b.updatedAt && a.deviceId === b.deviceId;

export interface MergeResult<T> {
  /** All records after the merge. */
  merged: T[];
  /** Records that must be written locally (new or newer on Drive). */
  toLocal: T[];
  /** True if Drive is missing something or has an older version: upload needed. */
  remoteOutdated: boolean;
}

export function mergeRecords<T extends Rec>(local: T[], remote: T[]): MergeResult<T> {
  const localById = new Map(local.map((r) => [r.id, r]));
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const merged: T[] = [];
  const toLocal: T[] = [];
  let remoteOutdated = false;

  for (const id of new Set([...localById.keys(), ...remoteById.keys()])) {
    const l = localById.get(id);
    const r = remoteById.get(id);
    const win = l && r ? winner(l, r) : (l ?? r)!;
    merged.push(win);
    if (!l || (r && !same(l, r) && win === r)) toLocal.push(r!);
    if (!r || (l && !same(l, r) && win === l)) remoteOutdated = true;
  }
  return { merged, toLocal, remoteOutdated };
}
