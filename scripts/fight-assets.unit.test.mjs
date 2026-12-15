import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('cached art, invalid dimensions, automatic retry and manual recovery', async (t) => {
  const vite = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom' });
  t.after(() => vite.close());
  const { prepareFightArt, fightArtManifest, drawFighter } = await vite.ssrLoadModule('/src/games/fight/fighterArt.ts');
  const fighters = ['moon-blade', 'knight-of-night'];
  const assets = [...fighters.flatMap((id) => fightArtManifest.fighters[id]), { src: fightArtManifest.backgrounds[0] }];
  const bad = assets.find(({ src }) => src.includes('/poses/moon-blade'));
  const dimensions = ({ cell }) => cell ? [cell * 4, cell] : [640, 640];
  const response = (size) => new Response(JSON.stringify(size));
  const cache = new Map(assets.map((asset) => [asset.src, response(asset === bad ? [16, 16] : dimensions(asset))]));

  t.mock.method(globalThis.URL, 'createObjectURL', (blob) => blob);
  t.mock.method(globalThis.URL, 'revokeObjectURL', () => {});
  globalThis.window = globalThis;
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: {
    async open() {
      return {
        async match(url) { return cache.get(url)?.clone(); },
        async put(url, res) { cache.set(url, res); },
      };
    },
  } });
  globalThis.Image = class {
    async decode() {
      [this.naturalWidth, this.naturalHeight] = JSON.parse(await this.src.text());
    }
    removeAttribute() {}
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.caches;
    delete globalThis.Image;
  });

  const warns = t.mock.method(console, 'warn', () => {});
  let online = false;
  const fetches = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.ok(url.startsWith(`${bad.src}&fight-art-retry=`));
    if (!online) throw new Error('offline');
    return response(dimensions(bad));
  });
  drawFighter({}, 'moon-blade', 0, 0, 10, 0, false, 'idle');

  const progress = [];
  const first = await prepareFightArt(fighters, 1, { onProgress: (status) => progress.push(status) });
  assert.deepEqual(first, [bad.src]);
  assert.equal(fetches.mock.callCount(), 1);
  assert.match(warns.mock.calls[0].arguments.join(' '), /moon-blade\.webp.*invalid dimensions/);
  assert.deepEqual(progress[0], { completed: 0, total: assets.length, failed: [] });
  assert.deepEqual(progress.at(-1), { completed: assets.length, total: assets.length, failed: [bad.src] });

  online = true;
  assert.deepEqual(await prepareFightArt(fighters, 1, { reload: true }), []);
  assert.equal(fetches.mock.callCount(), 2);
  assert.notEqual(fetches.mock.calls[0].arguments[0], fetches.mock.calls[1].arguments[0]);
  assert.deepEqual(await cache.get(bad.src).json(), dimensions(bad));
  assert.deepEqual(await prepareFightArt(fighters, 1), []);
  assert.equal(fetches.mock.callCount(), 2);

  online = false;
  const nextFighters = ['crimson-warrior', 'night-reaper'];
  for (const asset of [...nextFighters.flatMap((id) => fightArtManifest.fighters[id]), { src: fightArtManifest.backgrounds[1] }]) {
    cache.set(asset.src, response(dimensions(asset)));
  }
  assert.deepEqual(await prepareFightArt(nextFighters, 2, { reload: true }), []);
  assert.equal(fetches.mock.callCount(), 2);
});
