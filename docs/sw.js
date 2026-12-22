const prefix = "eco-" + self.registration.scope + "-",
  cacheName = prefix + "3.0.0";
const files = [
  "./",
  "manifest.webmanifest",
  "static/assets/mark.svg",
  "static/assets/icon-192.png",
  "static/assets/icon-512.png",
  "static/assets/valley.webp",
  "static/css/style.css?v=3",
  "static/vendor/fflate.js",
  ...[
    "icons",
    "words",
    "rules.js?v=3",
    "store",
    "scanner",
    "tools",
    "cloud",
    "script.js?v=3",
    "worker",
  ].map((v) => "static/js/" + (v.includes("?") ? v : v + ".js")),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) =>
        c.addAll(
          files.map(
            (k) =>
              new Request(new URL(k, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      ),
  ),
);
self.addEventListener("message", (e) => {
  if (e.data === "activate") self.skipWaiting();
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cacheName)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.registration.scope)) return;
  const path = r.url.slice(self.registration.scope.length).split("#")[0];
  const main =
    r.mode === "navigate" && ["", "index.html"].includes(path.split("?")[0]);
  if (!main && !path.startsWith("static/") && !files.includes(path)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(main ? "./" : r);
      if (cached) return cached;
      const res = await fetch(r);
      if (
        res.ok &&
        res.status === 200 &&
        res.type === "basic" &&
        !res.redirected
      ) {
        try {
          await cache.put(r, res.clone());
        } catch {}
      }
      return res;
    })(),
  );
});
