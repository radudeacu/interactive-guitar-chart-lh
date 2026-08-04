/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Every test in this project exercises pure functions (theory helpers,
    // chord-data validation, audio buffer generation), so no DOM is needed.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
