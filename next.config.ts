import type { NextConfig } from "next";

/**
 * Chronicle is exported as a fully static site (`out/`).
 * There is no server runtime, so there is nowhere for health data to be sent
 * or stored by us: everything lives in the user's browser (IndexedDB) and,
 * optionally, in storage the user already owns (Google Drive, iCloud Drive).
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    // jsPDF loads these only to turn HTML or SVG into a PDF, which the report doesn't do. Left in, they'd be saved for offline use too.
    resolveAlias: { html2canvas: "./src/lib/empty.ts", dompurify: "./src/lib/empty.ts", canvg: "./src/lib/empty.ts" },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
