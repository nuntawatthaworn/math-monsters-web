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
  // weigh progress by bytes: a 10 MB webp must move the bar more than a 2 KB icon
  const sizes = await Promise.all(urls.map((u) => sizeOf(u, signal)));
  const total = sizes.reduce((sum, n) => sum + n, 0) || 1;
  let doneBytes = 0;
  let next = 0;
  const failed: string[] = [];
  const inFlight = new Map<number, number>(); // bytes received so far by each file still downloading
  const report = () => {
    let sum = doneBytes;
    for (const bytes of inFlight.values()) sum += bytes;
    onProgress(Math.min(1, sum / total));
  };
  // small pool: hundreds of simultaneous downloads would stall the page
  const worker = async () => {
    while (next < urls.length) {
      const i = next++;
      const u = urls[i];
      inFlight.set(i, 0);
      const tick = (n: number) => {
        inFlight.set(i, (inFlight.get(i) ?? 0) + n);
        report();
      };
      try {
        const hit = await cache.match(u);
        if (hit && !isHtml(hit)) {
          tick(sizes[i]);
        } else {
          if (hit) await cache.delete(u);
          const response = await fetch(u, { signal, cache: hit ? 'reload' : 'default' });
          if (!response.ok || response.status !== 200 || isHtml(response)) {
            throw new Error(`Invalid asset response for ${u}`);
          }
          const body = await readCounting(response, tick);
          await cache.put(u, new Response(body, { headers: response.headers }));
        }
      } catch {
        failed.push(u);
      }
      inFlight.delete(i);
      doneBytes += sizes[i];
      report();
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return failed;
}

const UNKNOWN_SIZE = 100_000; // used when the server does not send Content-Length

async function sizeOf(url: string, signal?: AbortSignal): Promise<number> {
  try {
    const n = Number((await fetch(url, { method: 'HEAD', signal })).headers.get('content-length'));
    return n > 0 ? n : UNKNOWN_SIZE;
  } catch {
    return UNKNOWN_SIZE;
  }
}

// reads the body chunk by chunk so the bar moves while a big file is still downloading
async function readCounting(response: Response, onChunk: (bytes: number) => void): Promise<Blob> {
  if (!response.body) {
    const blob = await response.blob();
    onChunk(blob.size);
    return blob;
  }
  const reader = response.body.getReader();
  const parts: BlobPart[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    onChunk(value.byteLength);
  }
  return new Blob(parts, { type: response.headers.get('content-type') ?? '' });
}
