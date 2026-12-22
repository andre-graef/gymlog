import { useEffect, useState } from 'preact/hooks';
import { clearToken, getToken, handleRedirect, hasLoggedInBefore, login } from './auth';
import { checkLocalDb, checkPersistentStorage } from './db';
import { type DeviceInfo, formatBrowser, formatOS, getDeviceInfo } from './device';
import { AuthError, readTextFile, writeTextFile } from './drive';
import { ConfirmHost } from './components/confirm';
import { back, useRoute } from './router';
import { AddExercise } from './screens/add-exercise';
import { ExerciseForm } from './screens/exercise-form';
import { Exercises } from './screens/exercises';
import { Help } from './screens/help';
import { ExerciseHistory, HistoryList } from './screens/history';
import { Home } from './screens/home';
import { Info } from './screens/info';
import { Splash } from './screens/splash';
import { WorkoutScreen } from './screens/workout';

const TEST_FILE = 'gymlog-test.txt';
const SPLASH_MIN_MS = 2000;

export interface Env {
  device: DeviceInfo;
  localDb: string; // "OK" or failure reason
  persistent: string;
}

export type SyncStatus =
  | { kind: 'loading'; text: string }
  | { kind: 'login' }
  | { kind: 'success' }
  | { kind: 'error'; text: string };

export function App() {
  const [env, setEnv] = useState<Env | null>(null);
  const [sync, setSync] = useState<SyncStatus>({ kind: 'loading', text: 'LOADING...' });
  const [splashTimeUp, setSplashTimeUp] = useState(false);

  async function runSync(token: string, e: Env) {
    setSync({ kind: 'loading', text: 'SYNCING...' });
    try {
      const content =
        [
          `OS: ${formatOS(e.device)}`,
          `Browser: ${formatBrowser(e.device)}`,
          `App: v${__APP_VERSION__}`,
          `Local DB: ${e.localDb}`,
          `Persistent storage: ${e.persistent}`,
        ].join('\n') + '\n';
      const id = await writeTextFile(token, TEST_FILE, content);
      const readBack = await readTextFile(token, id);
      if (readBack !== content) throw new Error('Drive file content does not match');
      setSync({ kind: 'success' });
    } catch (err) {
      if (err instanceof AuthError) {
        clearToken();
        setSync({ kind: 'loading', text: 'RECONNECTING...' });
        login(true);
        return;
      }
      setSync({ kind: 'error', text: err instanceof Error ? err.message : String(err) });
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => setSplashTimeUp(true), SPLASH_MIN_MS);
    const redirect = handleRedirect();

    (async () => {
      const [device, localDb, persistent] = await Promise.all([
        getDeviceInfo(),
        checkLocalDb(),
        checkPersistentStorage(),
      ]);
      const e = { device, localDb, persistent };
      setEnv(e);

      if (redirect && !redirect.ok) {
        setSync(redirect.needsInteraction ? { kind: 'login' } : { kind: 'error', text: redirect.error });
        return;
      }
      const token = getToken();
      if (token) {
        runSync(token, e);
      } else if (hasLoggedInBefore()) {
        setSync({ kind: 'loading', text: 'RECONNECTING...' });
        login(true); // silent re-login, no tap needed
      } else {
        setSync({ kind: 'login' });
      }
    })();

    return () => clearTimeout(timer);
  }, []);

  // Splash stays for at least SPLASH_MIN_MS and until the sync has finished (success or failure).
  // It only blocks when a login is needed.
  const syncFinished = sync.kind === 'success' || sync.kind === 'error';
  if (!env || !splashTimeUp || !syncFinished) {
    return <Splash sync={sync} onLogin={() => login(false)} />;
  }
  return (
    <>
      <Screens env={env} sync={sync} />
      <ConfirmHost />
    </>
  );
}

function Screens({ env, sync }: { env: Env; sync: SyncStatus }) {
  const route = useRoute();
  switch (route.name) {
    case 'workout':
      return <WorkoutScreen key={route.id} id={route.id} />;
    case 'add-exercise':
      return <AddExercise workoutId={route.workoutId} />;
    case 'exercises':
      return <Exercises />;
    case 'history':
      return <HistoryList />;
    case 'exercise-history':
      return <ExerciseHistory key={route.exerciseId} exerciseId={route.exerciseId} />;
    case 'help':
      return <Help />;
    case 'exercise-form': {
      const { name: _route, ...params } = route;
      return <ExerciseForm key={location.hash} {...params} />;
    }
    case 'info':
      return <Info env={env} sync={sync} onClose={() => back()} />;
    default:
      return <Home />;
  }
}
