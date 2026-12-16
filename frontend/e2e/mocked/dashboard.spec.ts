import type { Page } from "@playwright/test";
import { newestReport, reports } from "../support/fixtures";
import { mockEmptyReports, mockReportsError } from "../support/mock-api";
import { expect, test } from "../support/test";

const { images, helmReleases = [], summary } = newestReport;
const PAGE_SIZE = 25;

/** Rows in the images table body. It is the first table on the page. */
function imageRows(page: Page) {
  return page.getByRole("table").first().locator("tbody tr");
}

test.describe("images table", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(imageRows(page)).toHaveCount(PAGE_SIZE);
  });

  test("search narrows the rows and Clear restores them", async ({ page }) => {
    await page.getByTestId("image-search").fill("grafana");
    await expect(imageRows(page)).toHaveCount(1);
    await expect(imageRows(page)).toContainText("grafana/grafana:10.4.0");
    await expect(page.getByTestId("images-match")).toHaveText(`1 of ${images.length} match`);

    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByTestId("images-match")).toHaveCount(0);
    await expect(imageRows(page)).toHaveCount(PAGE_SIZE);
  });

  test("select filters combine", async ({ page }) => {
    await page.getByRole("combobox", { name: "NS filter" }).click();
    await page.getByRole("option", { name: "monitoring" }).click();
    await expect(imageRows(page)).toHaveCount(2);

    await page.getByRole("combobox", { name: "Sig filter" }).click();
    await page.getByRole("option", { name: "Verified" }).click();
    await expect(imageRows(page)).toHaveCount(1);
    await expect(imageRows(page)).toContainText("prom/prometheus");
  });

  test("shows a message when nothing matches", async ({ page }) => {
    await page.getByTestId("image-search").fill("no-such-image");
    await expect(page.getByText("No images match filters")).toBeVisible();
  });

  test("pages through the rows and changes the page size", async ({ page }) => {
    const total = images.length;
    await expect(page.getByText(`1-${PAGE_SIZE} of ${total}`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Previous page" })).toBeDisabled();

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText(`${PAGE_SIZE + 1}-${total} of ${total}`)).toBeVisible();
    await expect(imageRows(page)).toHaveCount(total - PAGE_SIZE);
    await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();

    await page.getByRole("button", { name: "First page" }).click();
    await expect(imageRows(page)).toHaveCount(PAGE_SIZE);

    await page.getByRole("combobox", { name: "Rows per page" }).click();
    await page.getByRole("option", { name: "50/page" }).click();
    await expect(imageRows(page)).toHaveCount(total);
  });

  test("a stat card filters the table and toggles back off", async ({ page }) => {
    const card = page.getByTestId("stat-verified");
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("images-match")).toHaveText(
      `${summary.verifiedImages} of ${images.length} match`,
    );
    await expect(imageRows(page)).toHaveCount(summary.verifiedImages);

    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByTestId("images-match")).toHaveCount(0);
  });
});

test.describe("image detail drawer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await imageRows(page).filter({ hasText: "nginx:1.27.0" }).click();
    await expect(page.getByRole("dialog", { name: "Image details" })).toBeVisible();
  });

  test("shows the clicked image", async ({ page }) => {
    const drawer = page.getByRole("dialog", { name: "Image details" });
    await expect(drawer.getByRole("heading", { name: "nginx:1.27.0" })).toBeVisible();
    await expect(drawer).toContainText("Provenance attestation found");
    await expect(drawer).toContainText("Update available");
  });

  test("closes from the button, Escape, and the backdrop", async ({ page }) => {
    const drawer = page.getByRole("dialog", { name: "Image details" });
    const row = imageRows(page).filter({ hasText: "nginx:1.27.0" });

    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(drawer).toBeHidden();

    await row.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    await row.click();
    await expect(drawer).toBeVisible();
    await page.mouse.click(20, 450);
    await expect(drawer).toBeHidden();
  });
});

test("helm table lists every release", async ({ page }) => {
  await page.goto("/");
  const rows = page.getByRole("table").last().locator("tbody tr");
  await expect(rows).toHaveCount(helmReleases.length);
  for (const [i, release] of helmReleases.entries()) {
    await expect(rows.nth(i)).toContainText(release.releaseName);
    await expect(rows.nth(i)).toContainText(release.version);
  }
  await expect(rows.nth(0)).toContainText("Deployed");
  await expect(rows.nth(2)).toContainText("pending-upgrade");
});

test.describe("page states", () => {
  test("shows a spinner until the reports arrive", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/reports", async (route) => {
      await held;
      await route.fulfill({ json: reports });
    });

    await page.goto("/");
    const spinner = page.getByRole("main").getByRole("status");
    await expect(spinner).toBeVisible();
    await expect(page.getByTestId("timeline-item")).toHaveCount(0);

    release();
    await expect(page.getByTestId("timeline-item")).toHaveCount(reports.length);
    await expect(spinner).toHaveCount(0);
  });

  test("explains what to do when there are no reports", async ({ page }) => {
    await mockEmptyReports(page);
    await page.goto("/");
    await expect(page.getByText("No reports yet.")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });

  test("reports an API failure", async ({ page }) => {
    await mockReportsError(page);
    await page.goto("/");
    await expect(page.getByText("Failed to load reports")).toBeVisible();
  });
});
