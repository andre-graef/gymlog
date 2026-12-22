import type { Env } from '../app';
import { login } from '../auth';
import { formatBrowser, formatOS } from '../device';
import { formatDateTime } from '../model/dates';
import { SYNC_PROBLEMS } from '../sync/messages';
import { DATA_FILE } from '../sync/sync';
import { requestSync, useSyncState } from '../sync/scheduler';

function YesNo({ ok, reason }: { ok: boolean; reason?: string }) {
  return (
    <>
      <span class={ok ? 'ok' : 'err'}>{ok ? 'YES' : 'NO'}</span>
      {!ok && reason && <span class="reason">{reason}</span>}
    </>
  );
}

export function Info({ env, onClose }: { env: Env; onClose: () => void }) {
  const sync = useSyncState();
  const last = sync.lastSyncAt ? formatDateTime(sync.lastSyncAt) : 'NEVER';
  const needsLogin = sync.status === 'login-needed';
  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">INFO</span>
        <button class="topbar-btn" onClick={onClose}>
          BACK
        </button>
      </header>

      <main class="content">
        <dl class="info">
          <dt>OS</dt>
          <dd>{formatOS(env.device)}</dd>
          <dt>BROWSER</dt>
          <dd>{formatBrowser(env.device)}</dd>
          <dt>APP VERSION</dt>
          <dd>v{__APP_VERSION__}</dd>
          <dt>LAST SUCCESSFUL SYNC</dt>
          <dd>{last}</dd>
          <dt>SYNC STATUS</dt>
          <dd>
            {sync.status === 'syncing' ? (
              <span class="blink">SYNCING...</span>
            ) : (
              <YesNo
                ok={sync.status === 'ok'}
                reason={SYNC_PROBLEMS[sync.status] ?? sync.message ?? (sync.status === 'idle' ? 'NOT SYNCED YET' : undefined)}
              />
            )}
          </dd>
          <dt>DRIVE FILE</dt>
          <dd>{DATA_FILE}</dd>
          <dt>LOCAL DB ACCESSIBLE</dt>
          <dd>
            <YesNo ok={env.localDb === 'OK'} reason={env.localDb} />
          </dd>
        </dl>
        <button class="info-sync" onClick={() => (needsLogin ? login(false) : void requestSync())} disabled={sync.status === 'syncing'}>
          {needsLogin ? 'LOG IN' : 'SYNC NOW'}
        </button>
      </main>
    </div>
  );
}
