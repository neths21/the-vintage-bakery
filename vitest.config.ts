import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts with its own cache folder, so running dev servers cannot corrupt test runs.
export default defineConfig({
  plugins: [react()],
  cacheDir: 'node_modules/.vitest-cache',
  test: { environment: 'node', globals: true, setupFiles: ['./src/test-setup.ts'] },
})
