// Pixel-art icons as inline SVG (crisp at any size, colored via currentColor).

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
