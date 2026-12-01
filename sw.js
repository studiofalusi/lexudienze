/* Lex Studio – Udienze: fa funzionare l'app anche senza rete.
   Tiene in memoria solo i file dell'app (nessun dato delle pratiche: quelli stanno nella memoria
   dell'app sul dispositivo). Le chiamate a Google passano sempre dalla rete. */
const VERSIONE = "lexudienze-1.0.1";
const FILE = ["./", "index.html", "manifest.json", "icona-180.png", "icona-192.png", "icona-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(nomi => Promise.all(nomi.filter(n => n !== VERSIONE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // prima la rete (così l'app si aggiorna da sola), poi la copia salvata se non c'è rete
  // (con segnale debole non si aspetta più di 4 secondi)
  const rete = new Promise((ok, ko) => { setTimeout(() => ko(new Error("lenta")), 4000); fetch(e.request).then(ok, ko); });
  e.respondWith(
    rete.then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSIONE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then(r => r || caches.match("index.html")))
  );
});
