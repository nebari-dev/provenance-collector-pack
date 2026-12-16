import { defineConfig } from "vite";
import { exportFiles, newestReport, reports } from "./support/fixtures";

// Serves dist-e2e for the `mocked` project. Chromium sends <a download>
// requests outside Playwright's page.route(), so the Export menu needs a real
// HTTP reply. Only the newest report is served: any other filename means the UI
// asked for the wrong one, and the 404 fails the download.
const newest = reports[0].filename;

const DOWNLOADS: Record<string, { type: string; body: string }> = {
  [`/api/export?format=csv&filename=${newest}`]: { type: "text/csv", body: exportFiles.csv },
  [`/api/export?format=markdown&filename=${newest}`]: {
    type: "text/markdown",
    body: exportFiles.markdown,
  },
  [`/api/reports/${newest}`]: { type: "application/json", body: JSON.stringify(newestReport) },
};

export default defineConfig({
  build: { outDir: "dist-e2e" },
  plugins: [
    {
      name: "e2e-export-downloads",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          const file = DOWNLOADS[req.url];
          res.statusCode = file ? 200 : 404;
          res.setHeader("Content-Type", file?.type ?? "text/plain");
          res.end(file?.body ?? "not mocked\n");
        });
      },
    },
  ],
});
