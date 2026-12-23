// gerado por medidor/montar.mjs. Guarda só os arquivos do aplicativo; pedidos ao CRM passam direto.
const CACHE = 'medidor-8f7b6701';
const ARQUIVOS = ["./","./estilo.css","./app.css","./casa3d.js","./motor.js","./app.js","./tela.js","./pisos.json","./icone-32.png","./icone-180.png","./icone-192.png","./icone-512.png","./manifest.webmanifest","./index.html","./versao.js"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((n) => Promise.all(n.filter((k) => k.startsWith('medidor-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const alvo = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(alvo, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
