# Data rules

GymLog runs on several devices, and they may be on different app versions at the same time.
These rules keep old data readable and stop versions from breaking each other.

## Local database (Dexie / IndexedDB)

1. **Schema versions are append-only.** Never edit or remove an entry in `SCHEMA` (`src/db.ts`)
   once it is on `main`. Add a new version instead.
2. **Every new version is also added to `RELEASED`** in `tests/db-schema.test.ts`.
3. **Every data migration (`upgrade`) gets a test** that creates the old DB with sample data,
   opens it with the current code and checks the transformed records.
4. `stores` lists only the primary key and **indexed** fields. Non-indexed fields can be
   added without a schema version, but code must handle records where they are missing.
5. Tests run in GitHub Actions before every deploy. A failing test blocks the deploy.
6. `setupDbGuards()` reloads the app when a newer version upgrades the DB, or when this code
   is older than the DB on disk. Save user input immediately, so a reload never loses data.

## Records (decide once, hard to change later)

- **IDs are UUIDs** (`crypto.randomUUID()`), never auto-increment numbers.
  Two devices must be able to create records offline without clashing.
- **Every record has `updatedAt`** (ms timestamp) and **`deviceId`**. Used by sync to pick
  the newer version.
- **Deletes are soft:** set `deletedAt` instead of removing the record. Otherwise sync from
  another device brings the record back. Tombstones can be purged after e.g. 90 days.

## Drive sync

- Synced files are wrapped in an envelope:
  ```json
  { "schemaVersion": 3, "appVersion": "0.5.0", "updatedAt": 1766300000000, "records": [] }
  ```
- `schemaVersion` of the file **lower** than the app's → migrate after download
  (same record migration functions as the local DB), write back with the new version.
- `schemaVersion` of the file **higher** than the app's → **do not write.** Show
  "Please update the app" (usually: close and reopen). Reading is allowed if possible.
- **Merge per record, never overwrite the whole file blindly:** download → merge by
  `id` (newer `updatedAt` wins, tie → higher `deviceId`) → upload.
- Before upload, check the file has not changed since download (Drive `version` field).
  If it has, download and merge again.
- Never drop unknown fields of a record; a newer app version may need them.
