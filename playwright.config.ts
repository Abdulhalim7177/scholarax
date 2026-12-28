import { defineConfig, devices } from '@playwright/test';

/**
 * Browser journeys. Each worker runs its own copy of the app on a throwaway
 * database, so nothing here touches the data in your .env.
 *
 * Run `npm run build` first, then `npm run test:e2e`.
 */
export default defineConfig({
    testDir: './tests/e2e',
    globalSetup: './tests/e2e/support/global-setup.ts',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : 4,
    timeout: 45_000,
    expect: { timeout: 7_000 },
    reporter: [
        ['list'],
        ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ],
    use: {
        // The browser already on the machine; no separate download.
        channel: 'chrome',
        actionTimeout: 10_000,
        navigationTimeout: 15_000,
        timezoneId: 'Europe/London',
        locale: 'en-GB',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        {
            name: 'desktop',
            testIgnore: /phone\.spec/,
            use: {
                ...devices['Desktop Chrome'],
                channel: 'chrome',
                viewport: { width: 1366, height: 900 },
            },
        },
        {
            name: 'phone',
            testMatch: /phone\.spec/,
            use: { ...devices['Pixel 7'], channel: 'chrome' },
        },
    ],
});
