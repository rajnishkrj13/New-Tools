import { defineConfig, devices } from '@playwright/test';

/**
 * Browser checks (`npm run test:layout`), kept apart from the vitest unit tests in `tests/`.
 * They run against the production build: run `npm run build` first. A server already running
 * on the port is reused; otherwise `next start` is started for the run and stopped after it.
 */
const PORT = Number(process.env.LAYOUT_PORT ?? 3200);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  timeout: 10 * 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
