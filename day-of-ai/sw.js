/* Day of AI service worker — scope /day-of-ai/ (this file must live there).
   Shell = the single page (all 50 unit texts are inside it).
   Never caches: cross-origin requests (counter endpoint, Drive files,
   fonts, videos), non-GET, or non-OK responses. Cache names are
   namespaced dayofai- so other stations on this origin are untouched. */
"use strict";
var VERSION = "2026-12-11-v1";
var CACHE = "dayofai-pwa-" + VERSION;
var SHELL = new URL("./", self.location.href).href;          // /day-of-ai/
var OFFLINE = new URL("./offline.html", self.location.href).href;
var CORE = ["./", "./offline.html", "./manifest.json",
  "./assets/icon-144.png", "./assets/icon-192.png", "./assets/icon-384.png",
  "./assets/icon-512.png", "./assets/icon-maskable-512.png",
  "./assets/apple-touch-icon.png"];

function cacheOk(cache, key, res) {
  if (res && res.ok) return cache.put(key, res.clone());
  return Promise.resolve(); // error pages are never stored as success
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(CORE.map(function (u) {
        return fetch(u, { cache: "reload" }).then(function (res) {
          if (!res.ok) throw new Error("precache failed: " + u + " " + res.status);
          return cache.put(u, res);
        });
      }));
    }).then(function () {
      // Shared library bar: optional, so its absence never blocks install.
      return caches.open(CACHE).then(function (cache) {
        return fetch("/library-nav.js", { cache: "reload" }).then(function (res) {
          return cacheOk(cache, "/library-nav.js", res);
        }).catch(function () {});
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        // Only our own old versions; other stations share this origin.
        return (k.indexOf("dayofai-") === 0 && k !== CACHE) ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // counter/Drive/fonts: network only
  var scope = new URL("./", self.location.href).pathname; // /day-of-ai/
  var inScope = url.pathname.indexOf(scope) === 0;
  var sharedBar = url.pathname === "/library-nav.js";
  if (!inScope && !sharedBar) return;

  if (req.mode === "navigate") {
    // Network-first so updates arrive; ?unit= etc. share one shell entry.
    event.respondWith(
      fetch(req).then(function (res) {
        var isShell = url.pathname === scope || url.pathname === scope + "index.html";
        if (isShell && res.ok && (res.headers.get("content-type") || "").indexOf("text/html") >= 0) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(SHELL, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(SHELL).then(function (shell) {
          return shell || caches.match(OFFLINE);
        });
      })
    );
    return;
  }

  // Same-origin static files (icons, manifest, shared library bar):
  // stale-while-revalidate, OK responses only.
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        var network = fetch(req).then(function (res) {
          return cacheOk(cache, req, res).then(function () { return res; });
        }).catch(function () { return cached; });
        return cached || network;
      });
    })
  );
});
