import type { Env, SyncStatus } from '../app';
import { formatBrowser, formatOS } from '../device';

function YesNo({ ok, reason }: { ok: boolean; reason?: string }) {
  return (
    <>
      <span class={ok ? 'ok' : 'err'}>{ok ? 'YES' : 'NO'}</span>
      {!ok && reason && <span class="reason">{reason}</span>}
    </>
  );
}

export function Info({ env, sync, onClose }: { env: Env; sync: SyncStatus; onClose: () => void }) {
  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">INFO</span>
      </header>

      <main class="content">
        <dl class="info">
          <dt>OS</dt>
          <dd>{formatOS(env.device)}</dd>
          <dt>BROWSER</dt>
          <dd>{formatBrowser(env.device)}</dd>
          <dt>APP VERSION</dt>
          <dd>v{__APP_VERSION__}</dd>
          <dt>SYNC SUCCESSFUL</dt>
          <dd>
            <YesNo ok={sync.kind === 'success'} reason={sync.kind === 'error' ? sync.text : undefined} />
          </dd>
          <dt>LOCAL DB ACCESSIBLE</dt>
          <dd>
            <YesNo ok={env.localDb === 'OK'} reason={env.localDb} />
          </dd>
        </dl>
      </main>

      <footer class="bottombar">
        <button onClick={onClose}>CLOSE</button>
      </footer>
    </div>
  );
}
