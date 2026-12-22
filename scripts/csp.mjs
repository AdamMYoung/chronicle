/**
 * Runs after `next build`. Adds a Content-Security-Policy <meta> to each
 * exported page, listing a hash for every inline script on it. The browser
 * enforces this as well as the header in vercel.json, so an inline script runs
 * only if it was there at build time. (The header is written before the build,
 * so it can't hold the hashes.)
 */
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Script types the browser runs. Others, such as JSON-LD, are just data. */
const RUNS = new Set(["", "module", "text/javascript", "importmap"]);
const CHARSET = /<meta charSet="utf-8"\s*\/?>/i;

export function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = /\stype\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? "";
    if (!RUNS.has(type.toLowerCase())) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  return [...hashes];
}

export function addCsp(html) {
  // The character set has to stay first, so the policy goes straight after it.
  if (!CHARSET.test(html)) throw new Error("No charset meta to put the policy after");
  const policy = ["script-src 'self' https://accounts.google.com", ...inlineScriptHashes(html)].join(" ");
  return html.replace(CHARSET, (charset) => `${charset}<meta http-equiv="Content-Security-Policy" content="${policy}"/>`);
}

async function main(dir) {
  const pages = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith(".html"));
  if (!pages.length) throw new Error(`No pages found in ${dir}`);
  for (const page of pages) {
    const file = path.join(dir, page);
    await writeFile(file, addCsp(await readFile(file, "utf8")));
  }
  console.log(`Added a script policy to ${pages.length} pages`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(path.resolve(process.argv[2] ?? "out"));
