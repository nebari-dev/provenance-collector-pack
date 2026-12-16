import { readFileSync } from "node:fs";
import path from "node:path";
import type { MeResponse, ProvenanceReport, ReportEntry } from "@/lib/types";

const FIXTURES_DIR = path.join(import.meta.dirname, "..", "fixtures");

function readText(file: string): string {
  return readFileSync(path.join(FIXTURES_DIR, file), "utf-8");
}

function readJson<T>(file: string): T {
  return JSON.parse(readText(file)) as T;
}

/** GET /api/reports: two scans, newest first. */
export const reports = readJson<ReportEntry[]>("reports.json");
/** GET /api/reports when nothing has been collected yet. */
export const emptyReports = readJson<ReportEntry[]>("reports-empty.json");
/** GET /api/me with auth disabled. */
export const me = readJson<MeResponse>("me.json");
/** Non-2xx reply from the dashboard, which sends plain text errors. */
export const apiError = readJson<{ status: number; contentType: string; body: string }>(
  "api-error.json",
);

/** GET /api/reports/{filename} */
export function readReport(filename: string): ProvenanceReport {
  return readJson<ProvenanceReport>(`reports/${filename}`);
}

export const newestReport = readReport(reports[0].filename);

/** GET /api/export for the newest report, as rendered by the Go dashboard. */
export const exportFiles = {
  csv: readText("exports/provenance-report.csv"),
  markdown: readText("exports/provenance-report.md"),
};
