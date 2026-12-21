// Help / FAQ: questions that expand to their answer. At most one is open.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { CrownIcon, PersonIcon, TrophyIcon } from '../components/icons';
import { FAQ } from '../data/faq';
import { back } from '../router';

const ICONS: Record<string, () => ComponentChildren> = {
  trophy: () => <TrophyIcon label="Trophy" />,
  crown: () => <CrownIcon label="Crown" />,
  person: () => <PersonIcon label="Custom exercise" />,
};

/** Replaces {trophy}, {crown}, {person} with icons. */
function withIcons(text: string): ComponentChildren[] {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const icon = part.match(/^\{(\w+)\}$/)?.[1];
    return icon && ICONS[icon] ? <span key={i}>{ICONS[icon]()}</span> : part;
  });
}

export function Help() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">HELP</span>
        <button class="topbar-btn" onClick={() => back()}>
          BACK
        </button>
      </header>

      <main class="content faq">
        {FAQ.map((item) => {
          const open = item.id === openId;
          return (
            <section class={open ? 'faq-item open' : 'faq-item'} key={item.id}>
              <button
                class="faq-question"
                aria-expanded={open}
                aria-controls={`faq-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                <span class="chevron" aria-hidden="true">
                  {open ? 'v' : '>'}
                </span>
                <span>{item.question}</span>
              </button>
              {open && (
                <div class="faq-answer" id={`faq-${item.id}`}>
                  {item.answer.map((p, i) => (
                    <p key={i}>{withIcons(p)}</p>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}
