import "module-alias/register";
import { appConfig, skipTitles } from "@inveniosoftware/invenio-e2e";
import { defineConfig, devices } from "@playwright/test";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  /* Which tests run, for local runs and CI alike (see README "Choosing the tests"):
     E2E_READ_ONLY=1 runs only the tests that change no data (tag @readonly),
     e.g. against a production instance. */
  grep: /^(1|true)$/i.test(process.env.E2E_READ_ONLY ?? "") ? /@readonly/ : undefined,
  /* Tests of the invenio-e2e suites that don't apply to this repository, by title. */
  grepInvert: skipTitles(),
  /* Run tests in parallel. Tests use stored sessions and their own data, so they
     do not interfere; suites that must run in order configure it themselves. */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Number of parallel workers (override with --workers); at most the number of user sets from prepare-fixtures (default 8). */
  workers: process.env.CI ? 2 : 8,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  timeout: 120_000,
  /* Abort expect after this timeout */
  expect: { timeout: 10_000 },
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  // Multiple reporters (console + HTML)
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: appConfig.baseURL,

    /* Allow self-signed certificates */
    ignoreHTTPSErrors: true,

    /* Browser language (Accept-Language), e.g. E2E_LOCALE=cs: the tests must pass in any
       language the server has enabled (INVENIO_I18N_LANGUAGES). */
    locale: process.env.E2E_LOCALE,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",

    /* Collect screenshot when retrying the failed test. */
    screenshot: "on",

    /* Collect video when retrying the failed test. */
    video: "retain-on-failure",

    // headless: process.env.CI ? true : false, // CI vs local

    // launchOptions: {
    //   slowMo: process.env.CI ? 0 : 50,
    // },
  },

  /* Configure projects for major browsers */
  projects: [
    /* Log in all test users once (see tests/auth.setup.ts) */
    {
      name: "setup",
      testMatch: /auth\.setup\.ts$/,
      teardown: "teardown",
    },
    {
      name: "teardown",
      testMatch: /auth\.teardown\.ts$/,
    },
    {
      name: "chromium",
      testIgnore: [/api\/.*/, /phase2\.spec\.ts$/],
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        /* tests start logged in as their worker's own user (the `storageState` fixture) */
      },
    },
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* API Testing */
    {
      name: "API",
      testMatch: /api\/.*\.spec.ts/,
      use: {
        ...devices["Desktop Chrome"],
      },
      retries: 3,
      dependencies: ["setup"],
    },
    /* Phase 2: tests that must not run in parallel with others (tests/phase2.spec.ts),
       one at a time after the regular tests. Skipped if a test of phase 1 fails;
       run it alone (a --grep still runs all the dependencies) with
       --project=setup --no-deps, then --project=chromium-phase2 --no-deps. */
    {
      name: "chromium-phase2",
      testMatch: /phase2\.spec\.ts$/,
      dependencies: ["chromium", "API"],
      workers: 1,
      use: {
        ...devices["Desktop Chrome"],
        /* tests start logged in as their worker's own user (the `storageState` fixture) */
      },
    },
    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'pnpm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
