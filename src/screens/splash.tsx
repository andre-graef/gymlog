import { useState } from 'preact/hooks';
import type { StartupStatus } from '../app';
import { nextSplashLine } from '../model/splash-line';

export function Splash({ sync, onLogin }: { sync: StartupStatus; onLogin: () => void }) {
  // Picked once per app start (not on every re-render of the splash).
  const [line] = useState(nextSplashLine);
  return (
    <main class="splash">
      <img class="logo" src={`${import.meta.env.BASE_URL}icons/logo.svg`} alt="GymLog logo" />
      <h1>GYMLOG</h1>

      {/* Only shown when a login is needed; the sync status lives in the badge on Home. */}
      {sync.kind === 'login' && <button onClick={onLogin}>LOGIN WITH GOOGLE</button>}

      <p class="coming">{line}</p>
      <p class="version">v{__APP_VERSION__}</p>
    </main>
  );
}
