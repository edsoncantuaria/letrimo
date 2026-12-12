import { defineConfig, devices } from '@playwright/test';
import { APP_URL, STUB_PORT, STUB_URL, wranglerCommand } from './scripts/e2e-env.mjs';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: APP_URL, locale: 'pt-BR', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node e2e/stub-server.mjs',
      url: `${STUB_URL}/_health`,
      reuseExistingServer: false,
      env: { STUB_PORT: String(STUB_PORT) },
    },
    {
      command: `npm run e2e:prepare && ${wranglerCommand()}`,
      url: `${APP_URL}/entrar`,
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
