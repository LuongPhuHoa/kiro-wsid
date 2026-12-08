import { defineConfig } from 'vitest/config';

// No coverage threshold here: the 80% line floor is checked by Build and Test on the full suite.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
    },
  },
});
