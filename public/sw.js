const CACHE_PREFIX = "saveloop-static-";
const CACHE_VERSION = "v1";
const STATIC_CACHE = `${CACHE_PREFIX}${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/brand/saveloop/logo-on-light.svg",
  "/brand/saveloop/logo-on-dark.svg",
  "/brand/saveloop/app-icon-192.png",
  "/brand/saveloop/app-icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll(PRECACHE_URLS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== STATIC_CACHE)
        .map((key) => caches.delete(key)),
    );
    await self.clients.claim();
  })());
});

function isStaticPath(pathname) {
  return pathname.startsWith("/_next/static/")
    || pathname.startsWith("/brand/")
    || pathname === "/offline.html"
    || pathname === "/manifest.webmanifest";
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.type === "basic" && !response.redirected) {
    const url = new URL(request.url);
    const cacheControl = response.headers.get("cache-control") || "";
    const guardSafe = !/no-store|private/i.test(cacheControl);
    const immutableNextAsset = url.pathname.startsWith("/_next/static/")
      && /immutable/i.test(cacheControl);
    const publicAsset = url.pathname.startsWith("/brand/")
      || url.pathname === "/offline.html"
      || url.pathname === "/manifest.webmanifest";

    if (guardSafe && (immutableNextAsset || publicAsset)) {
      await cache.put(request, response.clone());
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(STATIC_CACHE);
        const offline = await cache.match(OFFLINE_URL);
        return offline ?? new Response("You're offline. Reconnect and try again.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })());
    return;
  }

  if (!isStaticPath(url.pathname)) return;
  event.respondWith(cacheFirst(request));
});
