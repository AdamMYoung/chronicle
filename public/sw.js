/*
 * Chronicle service worker: makes the whole app work offline.
 *
 * scripts/precache.mjs fills in the list below after each build. `first` is
 * what someone needs to log and read their diary, and must all be saved before
 * this version takes over. `rest` (guides, conditions and so on) is saved in
 * the background once a page is open, a few files at a time.
 *
 * - Hashed build files (/_next/static) never change, so the saved copy is used.
 * - Pages come from the network when it answers, and the saved copy if not.
 * It never sees diary data: that lives in IndexedDB, not in HTTP requests.
 */
const BUILD = { version: "dev", first: [], rest: [] }; // PRECACHE
const CACHE = `chronicle-${BUILD.version}`;
/** With a saved copy to hand, don't wait longer than this for a weak signal. */
const PATIENCE = 4000;
const isAsset = (path) => path.startsWith("/_next/static/");

/** Save a file unless it's there already. Build files are copied from the last version when they haven't changed. */
async function save(cache, path) {
  if (await cache.match(path)) return;
  const kept = isAsset(path) && (await caches.match(path));
  const res = kept || (await fetch(path, { cache: isAsset(path) ? "default" : "no-cache" }));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  await cache.put(path, res);
}

async function saveAll(paths, strict) {
  const cache = await caches.open(CACHE);
  const queue = [...paths];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      try {
        await save(cache, path);
      } catch (e) {
        if (strict) throw e;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

self.addEventListener("install", (event) => {
  event.waitUntil(saveAll(BUILD.first, true).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("chronicle-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Sent by each page once it has loaded. Anything missed last time is tried again.
self.addEventListener("message", (event) => {
  if (event.data === "save-rest") event.waitUntil(saveAll(BUILD.rest, false));
});

const NOT_SAVED = `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>You're offline</title>
<body style="font:1.1rem system-ui;max-width:32rem;margin:20vh auto;padding:0 1rem"><h1>You're offline</h1><p>This page hasn't been saved on this device yet. Your diary has.</p><p><a href="/">Go to Today</a></p>`;

async function answer(req, url) {
  const cache = await caches.open(CACHE);
  if (isAsset(url.pathname)) {
    const hit = await cache.match(url.pathname);
    if (hit) return hit;
  }
  // Key by path alone, so nothing typed into an address (?id=, ?q=) is stored.
  const key = url.origin + url.pathname;
  const network = fetch(req).then((res) => {
    if (res.ok && !res.redirected) void cache.put(key, res.clone());
    return res;
  });
  const saved = await cache.match(key);
  try {
    if (!saved) return await network;
    network.catch(() => {});
    return await Promise.race([network, new Promise((_, stop) => setTimeout(() => stop(new Error("slow")), PATIENCE))]);
  } catch {
    if (saved) return saved;
    // Anything that isn't a page has to fail as itself: Next then opens the page in full, which is saved.
    if (req.mode !== "navigate") return Response.error();
    if (!url.pathname.endsWith("/")) {
      const page = await cache.match(`${key}/`);
      if (page) return page;
    }
    return new Response(NOT_SAVED, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(answer(event.request, url));
});
