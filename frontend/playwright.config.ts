import { defineConfig, devices } from "@playwright/test";
import type { E2EOptions } from "./e2e/support/test";

// Two projects, picked by whether DASHBOARD_URL is set:
//
//   mocked  default. Builds and serves the SPA itself and answers every /api
//           call from e2e/fixtures. Needs no backend, cluster, or Keycloak.
//   live    DASHBOARD_URL points at an already running SPA backed by a real
//           dashboard. Runs e2e/shared only. Used by test-integration.yaml.
//
// Only one is registered at a time so a plain `npx playwright test` never tries
// to reach a cluster that isn't there.
const liveURL = process.env.DASHBOARD_URL;

const MOCKED_PORT = 4174;
const mockedURL = `http://127.0.0.1:${MOCKED_PORT}`;

const viewport = { width: 1440, height: 900 };

export default defineConfig<E2EOptions>({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  outputDir: "test-results",
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    ...devices["Desktop Chrome"],
    viewport,
    // Recorded on every run, not just on failure, so the CI artifact always
    // shows what the browser actually did.
    trace: "on",
    video: "on",
    screenshot: "only-on-failure",
  },
  projects: liveURL
    ? [
        {
          name: "live",
          testMatch: "shared/**/*.spec.ts",
          // One real backend is shared by every test.
          fullyParallel: false,
          workers: 1,
          use: { baseURL: liveURL, mockApi: false },
        },
      ]
    : [
        {
          name: "mocked",
          fullyParallel: true,
          use: {
            baseURL: mockedURL,
            mockApi: true,
            locale: "en-US",
            timezoneId: "UTC",
            contextOptions: { reducedMotion: "reduce" },
          },
        },
      ],
  webServer: liveURL
    ? undefined
    : {
        // A non-production build: keycloak.ts ignores window.__PW_E2E_AUTH__
        // in production mode. It goes to dist-e2e so a build that honors the
        // auth shim can never be mistaken for the shippable dist/.
        command: `npm run build:e2e && npm run preview:e2e -- --port ${MOCKED_PORT}`,
        url: mockedURL,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
