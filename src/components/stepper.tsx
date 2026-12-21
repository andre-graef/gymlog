// [-] value [+] control. Tap = one step. Hold = repeat, getting faster; after a while bigger steps.
// The value itself can be tapped to type a number (secondary input).
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

const HOLD_START_MS = 400;
const MIN_INTERVAL_MS = 60;
const FAST_AFTER_REPEATS = 15;
const FAST_FACTOR = 4;

interface StepperProps {
  /** Accessible name, e.g. "Weight set 1" */
  label: string;
  display: string;
  onStep: (steps: number) => void;
  parse: (text: string) => number | null;
  onSet: (value: number) => void;
  inputMode: 'numeric' | 'decimal' | 'text';
}

export function Stepper(p: StepperProps) {
  return (
    <div class="stepper">
      <HoldButton direction={-1} onStep={p.onStep} label={`${p.label} minus`}>
        -
      </HoldButton>
      <ValueInput label={p.label} display={p.display} parse={p.parse} onSet={p.onSet} inputMode={p.inputMode} />
      <HoldButton direction={1} onStep={p.onStep} label={`${p.label} plus`}>
        +
      </HoldButton>
    </div>
  );
}

function HoldButton(p: { direction: 1 | -1; onStep: (steps: number) => void; label: string; children: ComponentChildren }) {
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const onStep = useRef(p.onStep);
  onStep.current = p.onStep;

  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  // The first step happens on release, not on touch: if the finger starts scrolling,
  // the browser cancels the pointer and nothing changes by accident.
  const onPointerDown = () => {
    held.current = false;
    let interval = HOLD_START_MS;
    let repeats = 0;
    const tick = () => {
      held.current = true;
      repeats++;
      onStep.current(p.direction * (repeats > FAST_AFTER_REPEATS ? FAST_FACTOR : 1));
      interval = Math.max(MIN_INTERVAL_MS, interval * 0.8);
      timer.current = window.setTimeout(tick, interval);
    };
    timer.current = window.setTimeout(tick, HOLD_START_MS);
  };
  const onPointerUp = () => {
    stop();
    if (!held.current) onStep.current(p.direction);
  };

  return (
    <button
      type="button"
      class="step-btn"
      aria-label={p.label}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // Keyboard (Enter/Space) produces a click without pointer events.
        if (e.detail === 0) onStep.current(p.direction);
      }}
    >
      {p.children}
    </button>
  );
}

function ValueInput(p: Pick<StepperProps, 'label' | 'display' | 'parse' | 'onSet' | 'inputMode'>) {
  const [text, setText] = useState<string | null>(null); // null = not editing

  return (
    <input
      class="step-value"
      aria-label={p.label}
      inputMode={p.inputMode}
      value={text ?? p.display}
      onFocus={(e) => {
        setText(p.display);
        (e.currentTarget as HTMLInputElement).select();
      }}
      onInput={(e) => setText((e.currentTarget as HTMLInputElement).value)}
      onBlur={() => {
        if (text !== null) {
          const v = p.parse(text);
          if (v !== null) p.onSet(v);
        }
        setText(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
      }}
    />
  );
}
