import { defineConfig } from 'vitest/config';

// Tests live in tests/, app code in src/. Tests are never part of the app bundle.
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify('test') },
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
  },
});
