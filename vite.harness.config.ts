import { defineConfig } from 'vite'

export default defineConfig({
  root: 'tests/harness',
  worker: { format: 'es' },
  build: { outDir: '../../build/harness', emptyOutDir: true },
})
