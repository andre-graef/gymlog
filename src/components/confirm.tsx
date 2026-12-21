// 8-bit confirmation dialog. Usage: `if (await confirmDialog('DELETE THIS WORKOUT?', 'DELETE')) ...`
// <ConfirmHost /> must be mounted once (see app.tsx).
import { useEffect, useRef, useState } from 'preact/hooks';

interface Request {
  message: string;
  confirmLabel: string;
  resolve: (ok: boolean) => void;
}

let current: Request | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirmDialog(message: string, confirmLabel = 'OK'): Promise<boolean> {
  return new Promise((resolve) => {
    current?.resolve(false);
    current = { message, confirmLabel, resolve };
    emit();
  });
}

function close(ok: boolean) {
  const request = current;
  current = null;
  emit();
  request?.resolve(ok);
}

export function ConfirmHost() {
  const [, rerender] = useState(0);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => rerender((n) => n + 1);
    listeners.add(update);
    // Back button/gesture or Escape cancels the dialog instead of leaving it on top of another screen.
    const onPop = () => current && close(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && current && close(false);
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    return () => {
      listeners.delete(update);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    // Focus CANCEL, so an accidental Enter never deletes anything.
    if (current) cancelRef.current?.focus();
  });

  if (!current) return null;
  return (
    <div class="dialog-backdrop" onClick={() => close(false)}>
      <div
        class="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <p id="dialog-message">{current.message}</p>
        <div class="dialog-actions">
          <button ref={cancelRef} class="secondary" onClick={() => close(false)}>
            CANCEL
          </button>
          <button class="danger" onClick={() => close(true)}>
            {current.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
