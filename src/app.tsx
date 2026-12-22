import { useEffect, useState } from 'preact/hooks';
import { getToken, handleRedirect, hasLoggedInBefore, login } from './auth';
import { checkLocalDb, checkPersistentStorage } from './db';
import { type DeviceInfo, getDeviceInfo } from './device';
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
import { SYNC_PROBLEMS } from './sync/messages';
import { requestSync } from './sync/scheduler';

const SPLASH_MIN_MS = 4000;

export interface Env {
  device: DeviceInfo;
  localDb: string; // "OK" or failure reason
  persistent: string;
}

/** What the splash shows while starting. */
export type StartupStatus =
  | { kind: 'loading'; text: string }
  | { kind: 'login' }
  | { kind: 'success' }
  /** No connection: not an error, the app works offline and syncs later. */
  | { kind: 'offline' }
  | { kind: 'error'; text: string };

export function App() {
  const [env, setEnv] = useState<Env | null>(null);
  const [sync, setSync] = useState<StartupStatus>({ kind: 'loading', text: 'LOADING...' });
  const [splashTimeUp, setSplashTimeUp] = useState(false);

  /** Start-up sync. Here (and only here) an expired login may redirect to Google silently. */
  async function startupSync(justLoggedIn: boolean) {
    setSync({ kind: 'loading', text: 'SYNCING...' });
    const result = await requestSync();
    if (result.status === 'ok') return setSync({ kind: 'success' });
    if (result.status === 'offline') return setSync({ kind: 'offline' });
    if (result.status === 'login-needed') {
      // Fresh token rejected right away (e.g. access revoked): ask, don't redirect in a loop.
      if (justLoggedIn) return setSync({ kind: 'login' });
      setSync({ kind: 'loading', text: 'RECONNECTING...' });
      return login(true);
    }
    setSync({ kind: 'error', text: SYNC_PROBLEMS[result.status] ?? result.message ?? 'Unknown error' });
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
        startupSync(redirect?.ok === true);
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
  const syncFinished = sync.kind === 'success' || sync.kind === 'error' || sync.kind === 'offline';
  if (!env || !splashTimeUp || !syncFinished) {
    return <Splash sync={sync} onLogin={() => login(false)} />;
  }
  return (
    <>
      <Screens env={env} />
      <ConfirmHost />
    </>
  );
}

function Screens({ env }: { env: Env }) {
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
      return <Info env={env} onClose={() => back()} />;
    default:
      return <Home />;
  }
}
