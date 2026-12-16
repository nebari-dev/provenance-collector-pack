// The Run Scan button renders only when /api/me returns canRunScan: true. This
// covers that frontend gate with mocked /api/me and /api/scan replies, in both
// projects. Server-side enforcement is covered by
// internal/dashboard/auth_test.go and internal/dashboard/internal_server_test.go.

import type { Page } from "@playwright/test";
import { mockMe } from "../support/mock-api";
import { expect, test } from "../support/test";

const ADMIN = {
  authEnabled: true,
  email: "admin@example.com",
  groups: ["provenance-admins"],
  canRunScan: true,
};

/** Loads the page and waits until /api/me has been applied. */
async function gotoAfterMe(page: Page): Promise<void> {
  const me = page.waitForResponse("**/api/me");
  await page.goto("/");
  await me;
  await expect(page.getByTestId("images-total")).toBeVisible();
}

test.describe("Run Scan button visibility", () => {
  test("absent when auth is disabled", async ({ page }) => {
    await mockMe(page, { authEnabled: false, canRunScan: false });
    await gotoAfterMe(page);
    await expect(page.getByTestId("run-scan")).toHaveCount(0);
  });

  test("absent when user is authenticated but lacks an admin group", async ({ page }) => {
    await mockMe(page, {
      authEnabled: true,
      email: "alice@example.com",
      groups: ["platform-users"],
      canRunScan: false,
    });
    await gotoAfterMe(page);
    await expect(page.getByTestId("run-scan")).toHaveCount(0);
  });

  test("visible when user is in an admin group", async ({ page }) => {
    await mockMe(page, ADMIN);
    await gotoAfterMe(page);
    await expect(page.getByTestId("run-scan")).toBeVisible();
    await expect(page.getByTestId("run-scan")).toBeEnabled();
  });

  test("clicking the button posts to /api/scan", async ({ page }) => {
    await mockMe(page, ADMIN);
    let scanPosts = 0;
    await page.route("**/api/scan", async (route) => {
      expect(route.request().method()).toBe("POST");
      scanPosts++;
      await route.fulfill({
        status: 202,
        json: { jobName: "manual-scan-spec-stub", namespace: "default" },
      });
    });

    await gotoAfterMe(page);
    await page.getByTestId("run-scan").click();

    await expect(page.getByTestId("toast-success")).toContainText("manual-scan-spec-stub");
    await expect(page.getByTestId("run-scan")).toContainText(/scan running/i);
    expect(scanPosts).toBe(1);
  });

  // Stale permission: /api/me allowed scanning at page load, but /api/scan now
  // returns 403.
  test("403 on click surfaces an error toast and resets the button", async ({ page }) => {
    await mockMe(page, ADMIN);
    await page.route("**/api/scan", (route) =>
      route.fulfill({ status: 403, contentType: "text/plain", body: "forbidden" }),
    );

    await gotoAfterMe(page);
    const button = page.getByTestId("run-scan");
    await button.click();

    const toast = page.getByTestId("toast-error").filter({ hasText: "Scan request failed" });
    await expect(toast).toContainText("403");

    await expect(button).toBeEnabled();
    await expect(button).toContainText("Run Scan");
    await expect(button).not.toContainText(/scan running/i);
  });
});
