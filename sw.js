/* Vollwert. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten. Kopieren, Verändern und Weiterverbreiten nur mit schriftlicher Erlaubnis, siehe LICENSE. */
// Offline-Speicher: Seite und Code erst aus dem Netz, große feste Dateien erst aus dem Speicher.
const C = 'vollwert-v1', FEST = /\/(lebensmittel\.csv|ocr\/.+|pdf\/.+|zxing\.min\.js|[a-z]+\.woff2|glas-\d+\.png)$/;
const F = ['./', 'app.js', 'stil.css', 'wissen.js', 'lexikon.js', 'scan.js', 'lebensmittel.csv', 'gerichte.csv', 'zxing.min.js', 'manifest.webmanifest', 'figtree.woff2', 'gabarito.woff2', 'app.en.js', 'wissen.en.js', 'lexikon.en.js', 'scan.en.js', 'namen-en.csv', 'app.ru.js', 'wissen.ru.js', 'lexikon.ru.js', 'scan.ru.js', 'namen-ru.csv', 'glas-180.png', 'glas-192.png', 'glas-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
// Nur eigene Speicher löschen: andere Apps teilen sich dieselbe github.io-Adresse.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vollwert-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || u.search.includes('t=')) return; // ?t= ist die Update-Suche
  e.respondWith(caches.open(C).then(async c => {
    const da = await c.match(r, {ignoreSearch: true}); if (da && FEST.test(u.pathname)) return da;
    try { const a = await (r.mode === 'navigate' ? fetch(r.url, {cache: 'no-store'}) : fetch(r, {cache: 'no-cache'})); if (a.ok) e.waitUntil(c.put(u.origin + u.pathname, a.clone())); return a; }
    catch { return da || (r.mode === 'navigate' ? c.match('./') : Response.error()); }
  }));
});
