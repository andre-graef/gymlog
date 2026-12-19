import { useState } from 'preact/hooks';

export function Home({ onInfo }: { onInfo: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div class="screen">
      <header class="topbar">
        <span class="topbar-title">GYMLOG</span>
        <button class="burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span />
          <span />
          <span />
        </button>
      </header>

      {menuOpen && (
        <>
          <div class="menu-backdrop" onClick={() => setMenuOpen(false)} />
          <nav class="menu">
            <button
              class="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onInfo();
              }}
            >
              INFO
            </button>
          </nav>
        </>
      )}

      <main class="content" />
    </div>
  );
}
