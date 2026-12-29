// sw.js
// Minimal service worker for the Liquid Glass PWA. We only cache the
// app shell so the page can be opened offline; the WebGL pipeline
// obviously needs a live camera, but the UI loads.
//
// Cache strategy: cache-first for the app shell, network-first for
// anything else. New versions (cacheVersion bump) evict the old
// cache so we never serve stale code.

const CACHE = "kai-minis-lgs-shell-v1";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./themes.css",
  "./main.js",
  "./webgl.js",
  "./effects.js",
  "./recorder.js",
  "./mixer.js",
  "./combos.js",
  "./recordings-store.js",
  "./camera-utils.js",
  "./overlays.js",
  "./manifest.webmanifest",
  "./fx-presets.js",
  "./icons.js",
  "./audio-fx.js",
  "./palette.js",
  "./debug-hud.js",
  "./icon-192.png",
  "./icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("kai-minis-lgs-shell-") && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  // For navigation requests, try cache then fall back to network
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match("./index.html")))
    );
    return;
  }
  // Static assets: cache-first
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      if (res.ok) {
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
