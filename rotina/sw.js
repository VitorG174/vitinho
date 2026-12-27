// Abre do cache (rápido e offline) e atualiza por trás para a próxima abertura.
const CACHE = "rotina-v1";
const ARQUIVOS = [
  "./", "style.css", "logica.js", "app.js", "manifest.webmanifest",
  "fontes/barlow-500.woff2", "fontes/barlow-600.woff2", "fontes/barlow-700.woff2",
  "icones/icone-192.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // O domínio é dividido com outros projetos: só apaga caches da Rotina.
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("rotina-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const chave = e.request.mode === "navigate" ? "./" : e.request;
  const rede = fetch(e.request, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(chave, r.clone());
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith(caches.open(CACHE).then((c) => c.match(chave)).then((r) => r || rede));
});
