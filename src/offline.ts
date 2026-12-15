const CACHE = 'mm-v1'; // keep in sync with public/sw.js

export function registerOffline() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

type AssetOptions = {
  retryUrl: string;
  signal: AbortSignal;
  validate: (response: Response) => Promise<void>;
};

function isHtml(response: Response) {
  return response.headers.get('content-type')?.toLowerCase().includes('text/html');
}

async function warmValidatedAsset(url: string, options: AssetOptions) {
  const { retryUrl, signal, validate } = options;
  const cache = typeof caches === 'undefined' ? undefined : await caches.open(CACHE).catch(() => undefined);
  const hit = retryUrl === url ? await cache?.match(url) : undefined;
  const response = hit ?? await fetch(retryUrl, { signal, cache: retryUrl === url ? 'default' : 'reload' });
  if (!response.ok || response.status !== 200) throw new Error(`HTTP ${response.status}`);
  await validate(response.clone());
  signal.throwIfAborted();
  if (!hit) await cache?.put(url, response).catch(() => {});
}

/** Reports progress 0..1. Validated loads can also run when Cache Storage is unavailable. */
export async function warmCache(urls: string[], onProgress: (p: number) => void, options?: AssetOptions): Promise<boolean> {
  if (options) {
    const results = await Promise.allSettled(urls.map((url) => warmValidatedAsset(url, options)));
    onProgress(1);
    return results.every((result) => result.status === 'fulfilled');
  }
  return (await warmCacheFiles(urls, onProgress)).length === 0;
}

export async function warmCacheFiles(urls: string[], onProgress: (p: number) => void, signal?: AbortSignal): Promise<string[]> {
  if (!('caches' in window)) return urls;
  const cache = await caches.open(CACHE).catch(() => null);
  if (!cache) return urls;
  // these folders moved from PNG to WebP; free the old copies still sitting in the cache
  for (const req of await cache.keys().catch(() => [])) {
    if (/\/assets\/(sheets|monsters)\/[^/]+\.png$/.test(new URL(req.url).pathname)) await cache.delete(req).catch(() => {});
  }
  let done = 0;
  let next = 0;
  const failed: string[] = [];
  // small pool: hundreds of simultaneous downloads would stall the page
  const worker = async () => {
    while (next < urls.length) {
      const u = urls[next++];
      try {
        const hit = await cache.match(u);
        if (!hit || isHtml(hit)) {
          if (hit) await cache.delete(u);
          const response = await fetch(u, { signal, cache: hit ? 'reload' : 'default' });
          if (!response.ok || response.status !== 200 || isHtml(response)) {
            throw new Error(`Invalid asset response for ${u}`);
          }
          await cache.put(u, response);
        }
      } catch {
        failed.push(u);
      }
      onProgress(++done / urls.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return failed;
}
