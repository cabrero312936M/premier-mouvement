// Hors ligne (HTTPS ou localhost) : réseau d'abord, cache en secours. La musique, elle, vient toujours de Spotify.
const VERSION = "premier-mouvement-v2";
importScripts("decor.js");
const CORE = [...DECOR.map(n => `img/etape-${String(n).padStart(2, "0")}.jpg`), "decor.js", "./", "index.html", "style.css", "app.js", "donnees.js", "durees.js", "manifest.webmanifest", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("premier-mouvement-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
