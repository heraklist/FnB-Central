import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'src/hooks/__tests__/*.integration.test.ts',
      'src/components/tabs/__tests__/*.integration.test.tsx',
    ],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      reporter: ['text', 'html'],
    },
  },
});
