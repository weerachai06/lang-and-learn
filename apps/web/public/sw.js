// Keeps the page shell and its CSS and JS for when there is no network. Data (/api, /ws) is never kept.
const CACHE = "assets-v1";
const SHELL = "/";
const isAsset = (path) => path.startsWith("/assets/") && /\.(css|js)$/.test(path);

async function keepShell(cache, response) {
  const html = await response.clone().text();
  const old = await cache.match(SHELL);
  if (old && (await old.text()) === html) return;
  // A new build: the files of the old one are no longer asked for.
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (isAsset(path) && !html.includes(path)) await cache.delete(request);
  }
  await cache.put(SHELL, response);
  await cache.addAll(html.match(/\/assets\/[^"]+\.(?:css|js)/g) ?? []);
}

// The first visit loads its files before this worker exists, so they are fetched again here.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      const response = await fetch(SHELL, { cache: "no-cache" });
      if (response.ok) await keepShell(cache, response);
    }),
  );
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  // Pages: the network first, so a new build shows at once.
  if (request.mode === "navigate" && !/^\/(api|ws)\//.test(url.pathname)) {
    event.respondWith(
      fetch(request).then(
        (response) => {
          if (response.ok) {
            // Copied now: once the page has the response, its body can no longer be read.
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => keepShell(cache, copy)));
          }
          return response;
        },
        async () => (await caches.match(SHELL)) ?? Response.error(),
      ),
    );
    return;
  }

  // Built files carry a hash in their name, so a kept one is never out of date.
  if (isAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then(async (kept) => {
        if (kept) return kept;
        const response = await fetch(request);
        // A missing file is answered with the page itself, which must not be kept as CSS or JS.
        if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return response;
      }),
    );
  }
});
