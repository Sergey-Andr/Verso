const VERSION = "v1";
const SHELL_CACHE = `verso-shell-${VERSION}`;
const PAGES_CACHE = `verso-pages-${VERSION}`;
const ASSETS_CACHE = `verso-assets-${VERSION}`;
const DATA_CACHE = `verso-data-${VERSION}`;

const CURRENT_CACHES = [SHELL_CACHE, PAGES_CACHE, ASSETS_CACHE, DATA_CACHE];

const SHELL_URLS = [
  "/offline.html",
  "/manifest.webmanifest",
  "/logo.png",
  "/apple-touch-icon.png",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
  "/background/bg-night-sky.mobile.webp",
  "/shared/house.webp",
  "/shared/house.mobile.webp",
];

const PAGES_LIMIT = 20;
const DATA_LIMIT = 40;
const NETWORK_TIMEOUT_MS = 3500;

const DATA_HOSTS = [
  "api.open-meteo.com",
  "air-quality-api.open-meteo.com",
  "geocoding-api.open-meteo.com",
];

const trim = async (cacheName, limit) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= limit) return;
  await Promise.all(
    keys.slice(0, keys.length - limit).map((key) => cache.delete(key)),
  );
};

const putInCache = async (cacheName, request, response, limit) => {
  if (!response || !response.ok) return;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
  if (limit) await trim(cacheName, limit);
};

const fetchWithTimeout = (request, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("network timeout")), ms);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          SHELL_URLS.map((url) =>
            cache
              .add(new Request(url, { cache: "reload" }))
              .catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith("verso-") && !CURRENT_CACHES.includes(name),
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const handleNavigation = async (request) => {
  try {
    const response = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    await putInCache(PAGES_CACHE, request, response, PAGES_LIMIT);
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;

    const home = await caches.match("/");
    if (home) return home;

    const offline = await caches.match("/offline.html");
    if (offline) return offline;

    return Response.error();
  }
};

const handleAsset = async (request) => {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  await putInCache(ASSETS_CACHE, request, response);
  return response;
};

const handleData = async (request) => {
  try {
    const response = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    await putInCache(DATA_CACHE, request, response, DATA_LIMIT);
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
};

const isAsset = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/shared/") ||
  url.pathname.startsWith("/background/") ||
  url.pathname.startsWith("/icons/") ||
  /\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?)$/.test(url.pathname);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.origin === self.location.origin && isAsset(url)) {
    event.respondWith(handleAsset(request));
    return;
  }

  const isOwnApi =
    url.origin === self.location.origin && url.pathname.startsWith("/api/");

  if (isOwnApi || DATA_HOSTS.includes(url.hostname)) {
    event.respondWith(handleData(request));
  }
});
