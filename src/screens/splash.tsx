import type { StartupStatus } from '../app';

export function Splash({ sync, onLogin }: { sync: StartupStatus; onLogin: () => void }) {
  return (
    <main class="splash">
      <img class="logo" src={`${import.meta.env.BASE_URL}icons/logo.svg`} alt="GymLog logo" />
      <h1>GYMLOG</h1>

      <section class="box">
        {sync.kind === 'loading' && <p class="blink">{sync.text}</p>}
        {sync.kind === 'login' && <button onClick={onLogin}>LOGIN WITH GOOGLE</button>}
        {sync.kind === 'success' && <p class="ok">SYNC SUCCESSFUL</p>}
        {sync.kind === 'error' && <p class="err">SYNC FAILED</p>}
      </section>

      <p class="coming">SOMETHING GREAT IS COMING</p>
      <p class="version">v{__APP_VERSION__}</p>
    </main>
  );
}
