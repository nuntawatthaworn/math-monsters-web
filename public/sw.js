// Offline cache. Page-side warming (src/offline.ts) writes into the same cache name.
const CACHE = 'mm-v1';
const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const HASHED = /\/assets\/[^/]+-[A-Za-z0-9_-]{8}\.(js|css)$/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !HOSTS.includes(url.host)) return; // Supabase etc. go straight to the network
  if (sameOrigin && /^\/(socket\.io|api|health)/.test(url.pathname)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || Response.error()))
    );
    return;
  }

  // Fight art uses versioned keys. Validated retries write the canonical key from the page.
  const fightArt = sameOrigin && /^\/assets\/(fighters|fight-bg)\//.test(url.pathname);
  if (fightArt && url.searchParams.has('fight-art-retry')) return;

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (fightArt) return hit ?? fetch(req);
      const refresh = () =>
        fetch(req).then((res) => {
          const htmlFallback = sameOrigin && url.pathname.startsWith('/assets/')
            && res.headers.get('content-type')?.toLowerCase().includes('text/html');
          if (res.ok && res.status === 200 && !htmlFallback) cache.put(req, res.clone());
          return res;
        });
      if (hit) {
        if (!HASHED.test(url.pathname) && !/^\/assets\/music\//.test(url.pathname)) refresh().catch(() => {}); // stale-while-revalidate; hashed files never change
        return hit;
      }
      return refresh();
    })
  );
});
