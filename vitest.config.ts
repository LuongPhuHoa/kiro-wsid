import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/storage/**',
        'src/contracts/**',
        'src/preferences/**',
        'src/library/**',
        'src/recommender/**',
        'src/timer/**',
        'src/history/**',
        'src/app/**',
        'src/main-flow/**',
        'src/packs/**',
        'src/my-actions/**',
        'src/views.ts',
      ],
      thresholds: { lines: 80 },
    },
  },
});
