/*
 * Chronicle service worker – offline support for a static site.
 * - Hashed build assets (/_next/static) are cache-first: they never change.
 * - Pages are network-first, falling back to the cached copy when offline.
 * It never sees diary data: that lives in IndexedDB, not in HTTP requests.
 */
// v2: pages are cached by path only, never with a query string. The old cache is deleted on activate.
const CACHE = "chronicle-v2";
const CORE = ["/", "/log/", "/voice/", "/history/", "/calendar/", "/insights/", "/report/", "/settings/", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
    return;
  }

  // Key by path alone, so nothing typed into an address (?id=, ?q=) is stored.
  const key = new Request(url.origin + url.pathname);
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(() => caches.match(key).then((hit) => hit || caches.match("/"))),
  );
});
