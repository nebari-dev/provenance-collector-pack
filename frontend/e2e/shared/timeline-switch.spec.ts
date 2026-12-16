// Regression coverage for
// https://github.com/nebari-dev/provenance-collector-pack/issues/19: clicking a
// non-latest timeline entry must swap the images table, not just the stat cards.
//
// Needs exactly two reports. The newer one must include an image whose name
// contains $TIMELINE_NEW_IMAGE that is absent from the older one. The fixtures
// provide this for `mocked`; test-integration.yaml sets it up for `live`.

import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";

const NEW_IMAGE_MARKER = process.env.TIMELINE_NEW_IMAGE ?? "traefik/whoami";

test("timeline scan-switch updates stat cards AND images table", async ({ page }) => {
  await page.goto("/");

  const items = page.getByTestId("timeline-item");
  await expect(items, "expected exactly two reports in the timeline").toHaveCount(2);

  // Reports are sorted newest first.
  const newest = items.nth(0);
  const older = items.nth(1);

  await newest.click();
  await expect(newest).toHaveAttribute("aria-pressed", "true");
  const newestStat = await readStatAll(page);
  const newestTotal = await readImagesTotal(page);
  expect(newestTotal, "newest report should expose a non-zero image count").toBeGreaterThan(0);
  expect(
    await searchMatchCount(page, NEW_IMAGE_MARKER),
    `newest report must contain "${NEW_IMAGE_MARKER}"`,
  ).toBeGreaterThan(0);

  await older.click();
  await expect(older).toHaveAttribute("aria-pressed", "true");

  // The "(N)" section count is report.images.length, so pagination can't mask
  // the swap. This is what #19 reported as broken: the stat updated, the table
  // didn't.
  await expect
    .poll(() => readImagesTotal(page), "older report should list fewer images")
    .toBeLessThan(newestTotal);
  expect(await readStatAll(page), "older report should have a smaller Images stat").toBeLessThan(
    newestStat,
  );
  expect(
    await searchMatchCount(page, NEW_IMAGE_MARKER),
    `older report must NOT contain "${NEW_IMAGE_MARKER}"`,
  ).toBe(0);
});

/** The "Images" stat card value (summary.uniqueImages). */
async function readStatAll(page: Page): Promise<number> {
  return parseFirstInt(await page.getByTestId("stat-all").getByTestId("stat-value").textContent());
}

/** The Container Images section count, before pagination. */
async function readImagesTotal(page: Page): Promise<number> {
  return parseFirstInt(await page.getByTestId("images-total").textContent());
}

/** Searches for `needle`, returns N from "N of M match", and clears the box. */
async function searchMatchCount(page: Page, needle: string): Promise<number> {
  const search = page.getByTestId("image-search");
  await search.fill(needle);
  const count = parseFirstInt(await page.getByTestId("images-match").textContent());
  await search.fill("");
  return count;
}

function parseFirstInt(text: string | null): number {
  const match = text?.match(/\d+/);
  if (!match) throw new Error(`no number in "${text}"`);
  return Number(match[0]);
}
