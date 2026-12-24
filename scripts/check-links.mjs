#!/usr/bin/env node
/**
 * Checks that every external link in the content files still works.
 * Run with `npm run check:links`. NHS and NICE links must return 200;
 * other sites that block automated requests (403/429, or 202 for a bot check)
 * only produce a warning.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = new URL("../src/", import.meta.url).pathname;
const files = readdirSync(dir, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));
const urls = new Set();
for (const f of files) {
  const text = readFileSync(join(dir, f), "utf8");
  for (const m of text.matchAll(/https:\/\/[^\s"'`)]+/g)) urls.add(m[0]);
  // nhs("path", ...) helper in conditions.ts
  for (const m of text.matchAll(/nhs\("([^"]+)"/g)) urls.add(`https://www.nhs.uk/${m[1]}`);
  for (const m of text.matchAll(/nice\("([^"]+)"/g)) urls.add(`https://www.nice.org.uk/guidance/${m[1]}`);
}
// skip API endpoints used by the sync code
const skip = ["googleapis.com", "accounts.google.com"];
const list = [...urls].filter((u) => !skip.some((s) => u.includes(s)) && !u.includes("${") && !u.endsWith("/v3"));

let failed = 0;
await Promise.all(
  list.map(async (url) => {
    try {
      const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (link check)" } });
      const official = /nhs\.uk|nice\.org\.uk|gov\.uk/.test(url);
      if (res.status === 200) return;
      if (res.status >= 300 && res.status < 400) {
        console.log(`${official ? "REDIRECT" : "WARN    "} ${res.status} ${url} -> ${res.headers.get("location")}`);
        if (official) failed++;
      } else if ((!official || url.startsWith("https://111.nhs.uk")) && [202, 403, 429].includes(res.status)) {
        console.log(`WARN     ${res.status} ${url} (site blocks automated checks)`);
      } else {
        console.log(`FAIL     ${res.status} ${url}`);
        failed++;
      }
    } catch (e) {
      const official = /nhs\.uk|nice\.org\.uk|gov\.uk/.test(url);
      console.log(`${official ? "ERROR" : "WARN "}    ${url} ${e.message}`);
      if (official) failed++;
    }
  }),
);
console.log(`\nChecked ${list.length} links, ${failed} problem(s).`);
process.exit(failed ? 1 : 0);
