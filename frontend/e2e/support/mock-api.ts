import path from "node:path";
import type { Page } from "@playwright/test";
import type { MeResponse } from "@/lib/types";
import { apiError, emptyReports, me, readReport, reports } from "./fixtures";

/**
 * Answers every /api fetch from e2e/fixtures. Export downloads are the
 * exception: see e2e/vite.preview.config.ts. Playwright runs the most recently
 * added route first, so a test can override one endpoint with page.route() or
 * the helpers below.
 */
export async function mockApi(page: Page): Promise<void> {
  // Anything not mocked below fails loudly instead of reaching a real backend.
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 501, contentType: "text/plain", body: "not mocked" }),
  );
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
  await page.route("**/api/reports", (route) => route.fulfill({ json: reports }));
  await page.route("**/api/reports/*", (route) => {
    const filename = path.basename(new URL(route.request().url()).pathname);
    return reports.some((r) => r.filename === filename)
      ? route.fulfill({ json: readReport(filename) })
      : route.fulfill({ status: 404, contentType: "text/plain", body: "report not found\n" });
  });
}

/** Overrides GET /api/me. Call before page.goto(). */
export async function mockMe(page: Page, payload: Partial<MeResponse>): Promise<void> {
  await page.route("**/api/me", (route) => route.fulfill({ json: { ...me, ...payload } }));
}

/** Makes GET /api/reports return no reports. Call before page.goto(). */
export async function mockEmptyReports(page: Page): Promise<void> {
  await page.route("**/api/reports", (route) => route.fulfill({ json: emptyReports }));
}

/** Makes GET /api/reports fail. Call before page.goto(). */
export async function mockReportsError(page: Page): Promise<void> {
  await page.route("**/api/reports", (route) => route.fulfill(apiError));
}
