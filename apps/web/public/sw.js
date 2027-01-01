const CACHE = 'lyceum-shell-v31';
const RUNTIME = 'lyceum-runtime-v31';
const SHARE_CACHE = 'lyceum-share-v29';
const SHELL = ['/', '/manifest.webmanifest', '/learn', '/practice'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (/^lyceum-(shell|runtime)-v/.test(k) && ![CACHE, RUNTIME].includes(k)) {
            return caches.delete(k);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // 1. NEVER intercept or cache API requests
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') ||
      e.request.headers.has('RSC') || url.searchParams.has('_rsc')) {
    return;
  }

  // 2. Handle Share Target
  if (e.request.method === 'POST' && url.pathname === '/share-target') {
    e.respondWith(
      (async () => {
        const fd = await e.request.formData();
        const payload = {
          title: String(fd.get('title') || 'Shared doubt'),
          text: String(fd.get('text') || ''),
          url: String(fd.get('url') || ''),
        };
        await caches.open(SHARE_CACHE).then((c) =>
          c.put('/latest', new Response(JSON.stringify(payload), { headers: { 'Content-Type': 'application/json' } }))
        );
        return Response.redirect(new URL('/share?shared=1', self.location.origin), 303);
      })()
    );
    return;
  }

  if (e.request.method !== 'GET') return;

  // 3. Navigation / HTML pages: NETWORK-FIRST (so users always see newest version immediately)
  if (e.request.mode === 'navigate' || url.pathname === '/') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok && !res.redirected && !url.search && SHELL.includes(url.pathname) && res.headers.get('Content-Type')?.includes('text/html')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  if (!url.pathname.startsWith('/_next/static/') && !['image', 'font'].includes(e.request.destination)) return;
  // 4. Static assets: Stale-While-Revalidate
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fetchPromise = fetch(e.request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(RUNTIME).then((c) => c.put(e.request, copy));
          }
          return networkRes;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

self.addEventListener('sync', (e) => {
  if (e.tag !== 'lyceum-offline-sync') return;
  e.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
      for (const c of clients) c.postMessage({ type: 'LYCEUM_FLUSH_OFFLINE' });
    })()
  );
});

self.addEventListener('periodicsync', (e) => {
  if (e.tag !== 'lyceum-spaced-review') return;
  e.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
      for (const c of clients) c.postMessage({ type: 'LYCEUM_SR_REFRESH' });
    })()
  );
});


self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'lyceum-timetable') return;
  event.notification.close();
  const url = new URL('/settings/timetable', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(windows => {
    const planner = windows.find(w => w.url === url);
    return planner ? planner.focus() : self.clients.openWindow(url);
  }));
});
