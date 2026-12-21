// 8-bit dialogs. <ConfirmHost /> must be mounted once (see app.tsx).
//   if (await confirmDialog('DELETE THIS WORKOUT?', 'DELETE')) ...
//   const choice = await showDialog({ message, buttons: [{ label: 'OK', value: 'ok' }, ...] })
import { useEffect, useRef, useState } from 'preact/hooks';

export interface DialogButton<T> {
  label: string;
  value: T;
  variant?: 'secondary' | 'danger' | 'primary';
}

interface Request {
  message: string;
  buttons: DialogButton<unknown>[];
  resolve: (value: unknown) => void;
}

let current: Request | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Resolves with the chosen button's value, or undefined when dismissed (outside tap, back, Escape). */
export function showDialog<T>(opts: { message: string; buttons: DialogButton<T>[] }): Promise<T | undefined> {
  return new Promise((resolve) => {
    current?.resolve(undefined);
    current = { ...opts, resolve: resolve as (v: unknown) => void };
    emit();
  });
}

export async function confirmDialog(message: string, confirmLabel = 'OK'): Promise<boolean> {
  const ok = await showDialog({
    message,
    buttons: [
      { label: 'CANCEL', value: false, variant: 'secondary' },
      { label: confirmLabel, value: true, variant: 'danger' },
    ],
  });
  return ok === true;
}

/** Long labels do not fit side by side on a phone. */
const stack = (buttons: DialogButton<unknown>[]) => buttons.length > 2 || buttons.some((b) => b.label.length > 12);

function close(value: unknown) {
  const request = current;
  current = null;
  emit();
  request?.resolve(value);
}

export function ConfirmHost() {
  const [, rerender] = useState(0);
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => rerender((n) => n + 1);
    listeners.add(update);
    // Back button/gesture or Escape dismisses the dialog instead of leaving it on top of another screen.
    const onPop = () => current && close(undefined);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && current && close(undefined);
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => {
      listeners.delete(update);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    // Focus the first (safe) button, so an accidental Enter never deletes anything.
    if (current) firstRef.current?.focus();
  });

  if (!current) return null;
  return (
    <div class="dialog-backdrop" onClick={() => close(undefined)}>
      <div
        class="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <p id="dialog-message">{current.message}</p>
        <div class={stack(current.buttons) ? 'dialog-actions stacked' : 'dialog-actions'}>
          {current.buttons.map((b, i) => (
            <button key={b.label} ref={i === 0 ? firstRef : undefined} class={b.variant ?? ''} onClick={() => close(b.value)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
