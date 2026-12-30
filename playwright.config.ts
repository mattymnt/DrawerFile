import { defineConfig, devices } from '@playwright/test'

// In locale si usa Edge (già installato); la CI prova i tre motori.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: [
    { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
    { command: 'node scripts/serve.mjs harness 4174', url: 'http://127.0.0.1:4174', reuseExistingServer: !process.env.CI },
  ],
  projects: process.env.CI
    ? [
        { name: 'chromium', use: devices['Desktop Chrome'] },
        { name: 'firefox', use: devices['Desktop Firefox'] },
        { name: 'webkit', use: devices['Desktop Safari'] },
      ]
    : [{ name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } }],
})
