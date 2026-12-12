import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const isCI = Boolean(process.env.CI);
const baseURL = process.env.LIVE_BASE_URL || 'https://admin.open-bank.tech';

export default defineConfig({
  testDir: './tests/web',
  outputDir: 'test-results',
  timeout: 45 * 1000,
  expect: { timeout: 10 * 1000 },
  globalTimeout: isCI ? 30 * 60 * 1000 : undefined,
  maxFailures: isCI ? 5 : undefined,
  forbidOnly: isCI,
  fullyParallel: false,
  retries: isCI ? 2 : 1,
  workers: 1,

  reporter: [
    isCI ? ['github'] : ['list'],
    ['html', { open: 'never', outputFolder: 'reports' }],
    ['junit', { outputFile: 'reports/results.xml' }],
  ],

  use: {
    baseURL,
    headless: false,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15 * 1000,
    navigationTimeout: 30 * 1000,
    ignoreHTTPSErrors: process.env.IGNORE_HTTPS_ERRORS === 'true',
    trace: isCI ? 'retain-on-failure' : 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'chromium',
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        storageState: 'auth/auth.json',
      },
    },
  ],
});
