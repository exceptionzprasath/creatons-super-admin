import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const external = process.env.TEST_URL
const executablePath =
  process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: 'list',
  webServer: external
    ? undefined
    : {
        command: 'node server/index.js',
        port: 3145,
        env: {
          PORT: '3145',
          HOST: '127.0.0.1',
          CREATONS_DB: ':memory:',
          CREATONS_MODE: 'demo',
          NODE_ENV: 'test',
        },
      },
  use: {
    baseURL: external || 'http://127.0.0.1:3145',
    launchOptions: { executablePath },
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
  },
})
