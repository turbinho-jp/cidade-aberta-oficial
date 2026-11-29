/*
 * Service Worker do Cidade Aberta.
 * Objetivo: tornar o site instalável e abrir mais rápido, sem nunca mostrar dado velho.
 *  - Navegação (páginas): sempre pela rede; sem internet, mostra /offline.html.
 *  - /assets/* (arquivos com hash no nome, imutáveis): cache primeiro.
 *  - Ícones e favicon: cache primeiro (pré-carregados na instalação).
 *  - /api/* e qualquer requisição que não seja GET ou de outra origem: nunca passa pelo cache.
 * Para forçar a renovação de todo o cache, troque VERSION.
 */
const VERSION = "v1";
const CACHE = `ca-static-${VERSION}`;
const BASE = new URL(self.registration.scope).pathname; // "/" na Vercel
const PRECACHE = ["offline.html", "favicon.svg", "icons/icon-192.png", "icons/icon-512.png"].map((p) => BASE + p);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ca-static-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith(BASE + "api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(BASE + "offline.html")));
    return;
  }

  if (url.pathname.startsWith(BASE + "assets/") || PRECACHE.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && res.type === "basic") {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
