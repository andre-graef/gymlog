// Pixel-art icons as inline SVG (crisp at any size, colored via currentColor).

/** 10x8 burger menu: three bars. An SVG, because iOS Safari squeezes block elements inside buttons to width 0. */
export function BurgerIcon() {
  return (
    <svg class="pixel-icon burger-icon" viewBox="0 0 10 8" shape-rendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M0 0h10v2H0zM0 3h10v2H0zM0 6h10v2H0z" />
    </svg>
  );
}

/** 12x12 trash bin. */
export function TrashIcon() {
  return (
    <svg class="pixel-icon" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 0h4v1H4zM1 1h10v2H1zM2 3h8v1H2zM2 4h1v8H2zM9 4h1v8H9zM3 11h6v1H3zM4 5h1v5H4zM7 5h1v5H7z"
      />
    </svg>
  );
}

/** 8x10 little man: marks custom (user-made) exercises. */
export function PersonIcon({ label }: { label?: string }) {
  return (
    <svg
      class="pixel-icon person-icon"
      viewBox="0 0 8 10"
      shape-rendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <path fill="currentColor" d="M3 0h2v1H3zM3 1h2v1H3zM1 2h6v1H1zM0 3h1v1H0zM2 3h4v1H2zM7 3h1v1H7zM0 4h1v1H0zM2 4h4v1H2zM7 4h1v1H7zM2 5h4v1H2zM2 6h1v1H2zM5 6h1v1H5zM2 7h1v1H2zM5 7h1v1H5zM2 8h1v1H2zM5 8h1v1H5zM1 9h2v1H1zM5 9h2v1H5z" />
    </svg>
  );
}

/** 🏆 best set: [fill, path] pairs on a 10x10 grid. */
export const TROPHY_PIXELS: [string, string][] = [
  ['#f8b800', 'M0 0h10v1H0zM0 1h1v1H0zM2 1h1v1H2zM4 1h4v1H4zM9 1h1v1H9zM0 2h1v1H0zM2 2h1v1H2zM4 2h4v1H4zM9 2h1v1H9zM1 3h8v1H1zM2 4h4v1H2zM3 5h2v1H3zM4 6h1v1H4zM4 7h1v1H4zM2 8h4v1H2z'],
  ['#ac7c00', 'M6 4h2v1H6zM5 5h2v1H5zM5 6h1v1H5zM5 7h1v1H5zM6 8h2v1H6zM2 9h6v1H2z'],
  ['#fcfcfc', 'M3 1h1v1H3zM3 2h1v1H3z'],
];

/** 👑 best total: [fill, path] pairs on a 10x10 grid. */
export const CROWN_PIXELS: [string, string][] = [
  ['#f8b800', 'M0 1h1v1H0zM4 1h2v1H4zM9 1h1v1H9zM0 2h2v1H0zM3 2h4v1H3zM8 2h2v1H8zM0 3h10v1H0zM0 4h2v1H0zM3 4h7v1H3zM0 5h4v1H0zM6 5h4v1H6zM0 6h8v1H0z'],
  ['#ac7c00', 'M8 6h2v1H8zM0 7h10v1H0z'],
  ['#fcfcfc', 'M2 4h1v1H2z'],
  ['#f83800', 'M4 5h2v1H4z'],
];

/** Draws pixel data; usable inside another SVG (e.g. the progress chart). */
export function PixelPaths({ pixels }: { pixels: [string, string][] }) {
  return (
    <>
      {pixels.map(([fill, d]) => (
        <path key={d} fill={fill} d={d} />
      ))}
    </>
  );
}

function PixelIcon({ pixels, label }: { pixels: [string, string][]; label?: string }) {
  return (
    <svg
      class="pixel-icon pr-icon"
      viewBox="0 0 10 10"
      shape-rendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <PixelPaths pixels={pixels} />
    </svg>
  );
}

export const TrophyIcon = ({ label }: { label?: string }) => <PixelIcon pixels={TROPHY_PIXELS} label={label} />;
export const CrownIcon = ({ label }: { label?: string }) => <PixelIcon pixels={CROWN_PIXELS} label={label} />;
