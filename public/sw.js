const VERSION = "v2";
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

const isServerFailure = (response) =>
  response.status === 429 || response.status >= 500;

const NETWORK_STATE = "verso-network-state";
let lastReachable = null;

const reportNetwork = async (reachable) => {
  if (lastReachable === reachable) return;
  lastReachable = reachable;

  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage({
      type: NETWORK_STATE,
      reachable,
      at: Date.now(),
    });
  }
};

const navigationFallback = async (request) => {
  const cached = await caches.match(request);
  if (cached) return cached;

  const home = await caches.match("/");
  if (home) return home;

  return caches.match("/offline.html");
};

const handleNavigation = async (request) => {
  try {
    const response = await fetch(request);

    if (isServerFailure(response)) {
      await reportNetwork(false);
      const fallback = await navigationFallback(request);
      if (fallback) return fallback;
      return response;
    }

    await reportNetwork(true);
    await putInCache(PAGES_CACHE, request, response, PAGES_LIMIT);
    return response;
  } catch {
    await reportNetwork(false);
    const fallback = await navigationFallback(request);
    return fallback ?? Response.error();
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
    const response = await fetch(request);

    if (isServerFailure(response)) {
      await reportNetwork(false);
      const cached = await caches.match(request);
      if (cached) return cached;
      return response;
    }

    await reportNetwork(true);
    await putInCache(DATA_CACHE, request, response, DATA_LIMIT);
    return response;
  } catch (error) {
    await reportNetwork(false);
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

const NOTIFICATION_ICON = "/web-app-manifest-192x192.png";

const readPush = (event) => {
  try {
    return event.data ? event.data.json() : null;
  } catch {
    return null;
  }
};

self.addEventListener("push", (event) => {
  const message = readPush(event) ?? {};
  event.waitUntil(
    self.registration.showNotification(message.title || "Verso", {
      body: message.body || "",
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_ICON,
      tag: message.tag || "verso-weather",
      renotify: true,
      data: { url: message.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/",
    self.location.origin,
  ).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        const same = windows.find((client) => client.url === target);
        if (same) return same.focus();
        const any = windows.find((client) => "navigate" in client);
        if (!any) return self.clients.openWindow(target);
        return any
          .navigate(target)
          .then((client) => client?.focus())
          .catch(() => self.clients.openWindow(target));
      }),
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  const previous = event.oldSubscription;
  event.waitUntil(
    (event.newSubscription
      ? Promise.resolve(event.newSubscription)
      : previous
        ? self.registration.pushManager.subscribe(previous.options)
        : Promise.resolve(null)
    ).then((next) => {
      if (!next || !previous) return undefined;
      return fetch("/api/push/subscription", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldEndpoint: previous.endpoint,
          subscription: next.toJSON(),
        }),
      }).catch(() => undefined);
    }),
  );
});
