// Screen navigation on top of the browser history, so the phone's back button/gesture
// goes to the previous screen instead of closing the app.
import { useEffect, useState } from 'preact/hooks';
import { type Route, parseRoute } from './routes';

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

window.addEventListener('popstate', emit);
window.addEventListener('hashchange', emit);

/** How many app screens we can go back. 0 = first screen of this session. */
function depth(): number {
  return (history.state as { depth?: number } | null)?.depth ?? 0;
}

export function navigate(path: string, opts: { replace?: boolean } = {}): void {
  const url = `#${path}`;
  if (opts.replace) history.replaceState({ depth: depth() }, '', url);
  else history.pushState({ depth: depth() + 1 }, '', url);
  emit();
}

/** Goes back `steps` screens. If that is not possible (e.g. app opened on a deep link), goes to `fallback`. */
export function back(fallback = '/', steps = 1): void {
  if (depth() >= steps) history.go(-steps);
  else navigate(fallback, { replace: true });
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const update = () => setRoute(parseRoute(location.hash));
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return route;
}
