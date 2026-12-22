import { SPLASH_LINES } from '../data/splash-lines';

const KEY = 'gymlog.splashLine';

/** Line for a counter value: wraps around after the last line. */
export function lineAt(counter: number, lines: readonly string[] = SPLASH_LINES): string {
  return lines[((counter % lines.length) + lines.length) % lines.length];
}

/** The line for this app start; the next start shows the next one. */
export function nextSplashLine(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): string {
  const counter = Number(storage.getItem(KEY)) || 0;
  storage.setItem(KEY, String(counter + 1));
  return lineAt(counter);
}
