import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  reporter: 'list',
  use: { screenshot: 'only-on-failure', baseURL: 'http://127.0.0.1:4173', ...devices['Pixel 7'], locale: 'es-PE' },
  webServer: {
    command: 'npm run build:local && npm run preview:local',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
