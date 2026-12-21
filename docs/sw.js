const prefix = "eco-" + self.registration.scope + "-",
  cacheName = prefix + "4.0.0";
const files = [
  "./",
  "manifest.webmanifest",
  "static/assets/mark.svg",
  "static/assets/icon-192.png",
  "static/assets/icon-512.png",
  "static/assets/manrope.woff2",
  "static/assets/panorama.webp",
  ..."apple battery bin bottle box can device fabric garden0 garden1 garden2 garden3 garden4 garden5 glass island jar litter night paper process sorting tyre wood"
    .split(" ")
    .map((k) => "static/assets/models/" + k + ".webp"),
  "static/css/theme.css?v=4",
  "static/css/style.css?v=4",
  "static/vendor/fflate.js",
  ...[
    "icons",
    "words",
    "rules.js?v=3",
    "store",
    "scanner.js?v=4",
    "tools",
    "cloud",
    "experience.js?v=4",
    "script.js?v=4",
    "worker",
  ].map((v) => "static/js/" + (v.includes("?") ? v : v + ".js")),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(cacheName).then((c) =>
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
      const fresh = await caches.open(cacheName);
      for (const name of await caches.keys()) {
        if (!name.startsWith(prefix) || name === cacheName) continue;
        if (name === prefix + "3.0.0") {
          const previous = await caches.open(name);
          for (const req of await previous.keys()) {
            if (
              !/\/static\/(js\/(model\.js\?v=3|weights-\d\.js|classifier\.json)|vendor\/tf-backend-wasm[\w.-]*)$/.test(
                req.url,
              )
            )
              continue;
            try {
              const res = await previous.match(req);
              if (res?.ok) await fresh.put(req, res);
            } catch {}
          }
        }
        await caches.delete(name);
      }
      await self.clients.claim();
      // Warm 3D independently. Missing WebGL assets never prevent offline startup.
      if (!self.navigator.connection?.saveData) {
        try {
          await fresh.add("static/js/world.js?v=4");
        } catch {}
      }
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
