/* Moje wydatki – service worker. Przechowuje tylko pliki aplikacji (wygląd) oraz – na chwilę – obrazy udostępnione do aplikacji. Dane NIGDY nie są tu zapisywane. */
const CACHE = 'wydatki-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE && x !== 'share-inbox').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  /* Udostępnij → Wydatki: odbierz obrazy, odłóż je na chwilę i otwórz aplikację */
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData(), c = await caches.open('share-inbox');
        let i = 0;
        for (const f of fd.getAll('images')) { if (f && f.size) await c.put('/share-inbox/' + Date.now() + '-' + (i++), new Response(f, { headers: { 'Content-Type': f.type || 'image/png' } })); }
      } catch (err) {}
      return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* najpierw sieć (zawsze najnowsza wersja), a bez internetu – kopia z telefonu */
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
