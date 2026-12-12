const CACHE = 'mm-v1'; // keep in sync with public/sw.js

export function registerOffline() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

/** Downloads urls into the offline cache; reports progress 0..1. Resolves true when all are stored. */
export async function warmCache(urls: string[], onProgress: (p: number) => void): Promise<boolean> {
  if (!('caches' in window)) return false;
  const cache = await caches.open(CACHE);
  // these folders moved from PNG to WebP; free the old copies still sitting in the cache
  for (const req of await cache.keys()) {
    if (/\/assets\/(sheets|monsters)\/[^/]+\.png$/.test(new URL(req.url).pathname)) await cache.delete(req);
  }
  let done = 0;
  let next = 0;
  let ok = true;
  // small pool: hundreds of simultaneous downloads would stall the page
  const worker = async () => {
    while (next < urls.length) {
      const u = urls[next++];
      try {
        if (!(await cache.match(u))) await cache.add(u);
      } catch {
        ok = false;
      }
      onProgress(++done / urls.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return ok;
}
