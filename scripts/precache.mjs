/**
 * Runs after `next build` (and after csp.mjs, which changes the pages). Lists
 * what the service worker should save for offline use, and stamps it with a
 * version so browsers notice a new build.
 */
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Pages for reading about things. Useful offline, but not worth waiting for. */
const LATER = /^\/(conditions|guides|privacy|terms)\//;
/** Except this one. */
const URGENT = "/guides/urgent-help/";
const PLACEHOLDER = /^const BUILD = .*\/\/ PRECACHE$/m;

/** out/log/food/index.html is served at /log/food/. */
export const pagePath = (file) => `/${file.split(path.sep).join("/").replace(/(^|\/)index\.html$/, "$1")}`;

/** `pages` maps each page's address to its HTML; `assets` are the hashed build files. */
export function plan(pages, assets, extras = []) {
  const known = new Set(assets);
  const first = new Set(extras);
  const paths = [...pages.keys()].filter((p) => p.endsWith("/"));
  const now = paths.filter((p) => p === URGENT || !LATER.test(p));
  for (const p of now) {
    first.add(p);
    for (const [asset] of pages.get(p).matchAll(/\/_next\/static\/[^"'\\?\s)]+/g)) if (known.has(asset)) first.add(asset);
  }
  const rest = [...paths, ...assets].filter((x) => !first.has(x));
  return { first: [...first].sort(), rest: rest.sort() };
}

async function main(dir) {
  const files = (await readdir(dir, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.relative(dir, path.join(f.parentPath, f.name)));
  const pages = new Map(await Promise.all(files.filter((f) => f.endsWith(".html")).map(async (f) => [pagePath(f), await readFile(path.join(dir, f), "utf8")])));
  const assets = files.map((f) => `/${f.split(path.sep).join("/")}`).filter((f) => f.startsWith("/_next/static/") && !f.endsWith(".map"));
  const list = plan(pages, assets, ["/manifest.webmanifest", "/icon.svg"]);
  if (!list.first.includes("/")) throw new Error("Today is missing from the build");

  const hash = createHash("sha256").update(JSON.stringify(list));
  for (const [p, html] of [...pages].sort(([a], [b]) => (a < b ? -1 : 1))) hash.update(p).update(html);
  const build = { version: hash.digest("hex").slice(0, 12), ...list };
  const file = path.join(dir, "sw.js");
  const sw = await readFile(file, "utf8");
  if (!PLACEHOLDER.test(sw)) throw new Error("sw.js has nowhere to put the list");
  await writeFile(file, sw.replace(PLACEHOLDER, () => `const BUILD = ${JSON.stringify(build)};`));
  console.log(`Offline: ${list.first.length} files straight away, ${list.rest.length} in the background`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(path.resolve(process.argv[2] ?? "out"));
