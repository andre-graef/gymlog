import { useEffect, useState } from 'preact/hooks';
import { clearToken, getToken, handleRedirect, hasLoggedInBefore, login } from './auth';
import { checkLocalDb, checkPersistentStorage } from './db';
import { AuthError, readTextFile, writeTextFile } from './drive';
import { detectOS } from './os';

const TEST_FILE = 'gymlog-test.txt';

type Status =
  | { kind: 'loading'; text: string }
  | { kind: 'login' }
  | { kind: 'success'; os: string; localDb: string }
  | { kind: 'error'; text: string };

export function App() {
  const [status, setStatus] = useState<Status>({ kind: 'loading', text: 'LOADING...' });

  async function sync(token: string) {
    const os = detectOS();
    setStatus({ kind: 'loading', text: 'SYNCING...' });
    try {
      const localDb = await checkLocalDb();
      const persistent = await checkPersistentStorage();
      const content = [`OS: ${os}`, `Local DB: ${localDb}`, `Persistent storage: ${persistent}`].join('\n') + '\n';
      const id = await writeTextFile(token, TEST_FILE, content);
      const readBack = await readTextFile(token, id);
      if (readBack !== content) throw new Error('Drive file content does not match');
      setStatus({ kind: 'success', os, localDb });
    } catch (e) {
      if (e instanceof AuthError) {
        clearToken();
        setStatus({ kind: 'loading', text: 'RECONNECTING...' });
        login(true);
        return;
      }
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    }
  }

  function syncOrLogin() {
    const token = getToken();
    if (token) {
      sync(token);
    } else {
      setStatus({ kind: 'loading', text: 'RECONNECTING...' });
      login(true);
    }
  }

  useEffect(() => {
    const result = handleRedirect();
    if (result && !result.ok) {
      setStatus(result.needsInteraction ? { kind: 'login' } : { kind: 'error', text: result.error });
      return;
    }
    const token = getToken();
    if (token) sync(token);
    else if (hasLoggedInBefore()) syncOrLogin(); // silent re-login, no tap needed
    else setStatus({ kind: 'login' });
  }, []);

  return (
    <main>
      <img class="logo" src={`${import.meta.env.BASE_URL}icons/logo.svg`} alt="GymLog logo" />
      <h1>GYMLOG</h1>

      <section class="box">
        {status.kind === 'loading' && <p class="blink">{status.text}</p>}
        {status.kind === 'login' && (
          <button onClick={() => login(false)}>LOGIN WITH GOOGLE</button>
        )}
        {status.kind === 'success' && (
          <>
            <p class="ok">SYNC SUCCESSFUL</p>
            <p class="small">OS: {status.os}</p>
            <p class="small" style={status.localDb === 'OK' ? undefined : { color: 'var(--red)' }}>LOCAL DB: {status.localDb}</p>
            <button onClick={syncOrLogin}>SYNC AGAIN</button>
          </>
        )}
        {status.kind === 'error' && (
          <>
            <p class="err">SYNC FAILED</p>
            <p class="small">{status.text}</p>
            <button onClick={() => login(false)}>LOGIN AGAIN</button>
          </>
        )}
      </section>

      <p class="coming">SOMETHING GREAT IS COMING</p>
      <p class="version">v{__APP_VERSION__}</p>
    </main>
  );
}
