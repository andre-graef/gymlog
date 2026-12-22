import { flushSaves } from './save-queue';

// Google OAuth 2.0 via full-page redirect (token flow).
// Redirects work reliably in installed iOS PWAs, unlike popups, and need no user tap,
// so an expired token can be renewed automatically with prompt=none.

const CLIENT_ID = '60778781811-r1t4em29pt6p4rdfm7p5k7c8032mungd.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const REDIRECT_URI = location.origin + import.meta.env.BASE_URL;

const KEY = {
  token: 'gymlog.token',
  expiresAt: 'gymlog.tokenExpiresAt',
  state: 'gymlog.oauthState',
  hasLoggedIn: 'gymlog.hasLoggedIn',
  /** Screen (URL hash) to return to after the Google login. */
  returnTo: 'gymlog.returnTo',
};

// Errors after which the user has to act (login, consent, pick account, or they cancelled).
const INTERACTION_ERRORS = ['access_denied', 'interaction_required', 'login_required', 'consent_required', 'account_selection_required'];

export type RedirectResult = { ok: true } | { ok: false; needsInteraction: boolean; error: string };

/** Parses the OAuth response from the URL hash, if present. Call once on startup. */
export function handleRedirect(): RedirectResult | null {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('access_token') && !params.has('error')) return null;

  // Back to the screen the user was on before the login (e.g. a workout).
  const returnTo = localStorage.getItem(KEY.returnTo) ?? '';
  localStorage.removeItem(KEY.returnTo);
  history.replaceState(null, '', location.pathname + location.search + (returnTo.startsWith('#/') ? returnTo : ''));
  const expectedState = localStorage.getItem(KEY.state);
  localStorage.removeItem(KEY.state);
  if (!expectedState || params.get('state') !== expectedState) {
    return { ok: false, needsInteraction: true, error: 'Login state mismatch' };
  }

  const error = params.get('error');
  if (error) return { ok: false, needsInteraction: INTERACTION_ERRORS.includes(error), error };

  const expiresIn = Number(params.get('expires_in') ?? 3600);
  localStorage.setItem(KEY.token, params.get('access_token')!);
  localStorage.setItem(KEY.expiresAt, String(Date.now() + (expiresIn - 60) * 1000));
  localStorage.setItem(KEY.hasLoggedIn, '1');
  return { ok: true };
}

export function getToken(): string | null {
  const token = localStorage.getItem(KEY.token);
  const expiresAt = Number(localStorage.getItem(KEY.expiresAt) ?? 0);
  return token && Date.now() < expiresAt ? token : null;
}

export function clearToken(): void {
  localStorage.removeItem(KEY.token);
  localStorage.removeItem(KEY.expiresAt);
}

export function hasLoggedInBefore(): boolean {
  return localStorage.getItem(KEY.hasLoggedIn) === '1';
}

/**
 * Navigates to Google. silent=true asks Google to return immediately without showing any screen.
 * Pending workout changes are written first, and the current screen is remembered to come back to.
 */
export async function login(silent: boolean): Promise<void> {
  await flushSaves();
  if (location.hash.startsWith('#/')) localStorage.setItem(KEY.returnTo, location.hash);
  const state = crypto.randomUUID();
  localStorage.setItem(KEY.state, state);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'token',
    scope: SCOPE,
    include_granted_scopes: 'true',
    state,
  });
  if (silent) params.set('prompt', 'none');
  location.assign(`${AUTH_URL}?${params}`);
}
