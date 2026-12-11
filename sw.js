/* Service worker (FIXED 2026-12-11): the supplied sw.js raced network against a
   4s timeout and fell back to the cache, so on slow mobile data it served
   STALE HTML/JS — exactly the stale-page problem this forum already fights
   (vercel.json sets HTML/JS max-age=0 must-revalidate). Fixed policy:
   - Pages, scripts and the manifest: NETWORK ONLY, never cached, never served
     stale. The forum is a live Supabase app and needs the network anyway.
     If the network fails, show a tiny offline page instead of old content.
   - /media/ sample media + icons: cache-first (versioned cache, bumped here).
   - Old caches from sf-v5 are deleted on activate. */
const V = 'sf-v6';
const PRE = ["manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const put = res => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; };
  if (/\/media\//.test(u.pathname) || /^\/icons\//.test(u.pathname)) {
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(put)));
    return;
  }
  /* Pages + scripts + manifest: network only. Never cache, never serve stale. */
  e.respondWith(fetch(r).catch(() => new Response(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد اتصال</title><style>body{font-family:sans-serif;background:#0b1f3f;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}h1{color:#f0cd6e}</style></head><body><div><h1>لا يوجد اتصال بالإنترنت</h1><p>تحقق من اتصالك ثم أعد تحميل الصفحة.</p></div></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
