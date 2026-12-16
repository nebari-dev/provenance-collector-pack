// Drives the Export menu for each format, captures the download, and checks its
// shape against the report it was rendered from. In `live` that report comes
// from the dashboard API, so this validates the Go renderer. In `mocked` the
// files are recorded dashboard output, so this validates that the menu requests
// and downloads the right thing.

import { readFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import type { ProvenanceReport, ReportEntry } from "@/lib/types";
import { newestReport } from "../support/fixtures";
import { expect, test } from "../support/test";

const CSV_HEADER =
  "Image,Namespace,Workload Kind,Workload Name,Digest,Signed,Verified,SLSA Provenance,SBOM,SBOM Format,Update Available,Current Tag,Latest In Major";

/** The report the dashboard opens on. */
async function loadTruth(mockApi: boolean, request: APIRequestContext): Promise<ProvenanceReport> {
  if (mockApi) return newestReport;
  const list = await request.get("/api/reports");
  expect(list.ok(), "GET /api/reports must succeed").toBeTruthy();
  const reports = (await list.json()) as ReportEntry[];
  expect(reports.length, "expected at least one report").toBeGreaterThan(0);
  const latest = await request.get(`/api/reports/${reports[0].filename}`);
  expect(latest.ok(), "GET /api/reports/<latest> must succeed").toBeTruthy();
  return (await latest.json()) as ProvenanceReport;
}

test.describe("Export menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // The export links point at the selected report once it has loaded.
    await expect(page.getByTestId("images-total")).toBeVisible();
  });

  test("toggles open and closed", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Export" });
    const csvItem = page.getByRole("menuitem", { name: "CSV" });
    await expect(csvItem).toHaveCount(0);

    await trigger.click();
    await expect(csvItem).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(csvItem).toHaveCount(0);

    await trigger.click();
    await expect(csvItem).toBeVisible();
    await page.getByRole("heading", { name: "Provenance", exact: true }).click();
    await expect(csvItem).toHaveCount(0);
  });

  test("CSV has the expected header and one row per image", async ({ page, mockApi, request }) => {
    const truth = await loadTruth(mockApi, request);
    const csv = await download(page, "CSV");

    const [header, ...rows] = csv.split("\n").filter((l) => l.length > 0);
    expect(header).toBe(CSV_HEADER);
    expect(rows.length, "one CSV row per image in the source report").toBe(truth.images.length);
    for (const { image } of truth.images) {
      expect(
        rows.some((row) => row.startsWith(`${csvField(image)},`)),
        `CSV must contain a row for ${image}`,
      ).toBeTruthy();
    }
  });

  test("Markdown has the expected sections", async ({ page, mockApi, request }) => {
    const truth = await loadTruth(mockApi, request);
    const md = await download(page, "Markdown");

    expect(md).toContain("# Provenance Report");
    expect(md).toContain("## Summary");
    expect(
      markdownRows(md, "## Container Images"),
      "one Markdown image row per image in the source report",
    ).toHaveLength(truth.images.length);

    const helmReleases = truth.helmReleases ?? [];
    if (helmReleases.length > 0) {
      expect(
        markdownRows(md, "## Helm Releases"),
        "one Markdown helm row per release in the source report",
      ).toHaveLength(helmReleases.length);
    }
  });

  test("JSON matches the API response", async ({ page, mockApi, request }) => {
    const truth = await loadTruth(mockApi, request);
    expect(JSON.parse(await download(page, "JSON"))).toEqual(truth);
  });
});

/** Picks a format from the Export menu and returns the downloaded file's text. */
async function download(page: Page, format: string): Promise<string> {
  await page.getByRole("button", { name: "Export" }).click();
  const started = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: format }).click();
  return readFileSync(await (await started).path(), "utf-8");
}

/** Mirrors the server's csvEscape. */
function csvField(value: string): string {
  return /[,"\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Data rows of the table under `heading`, without its header and separator. */
function markdownRows(md: string, heading: string): string[] {
  const section = md.split(`${heading}\n`)[1];
  expect(section, `"${heading}" section must exist`).toBeTruthy();
  return section
    .split("\n## ")[0]
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2);
}
