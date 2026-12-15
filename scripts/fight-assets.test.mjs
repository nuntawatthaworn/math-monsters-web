import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const pose = '/assets/fighters/poses/moon-blade.webp';
const isArt = (path) => /^\/assets\/(fighters|fight-bg)\//.test(path);

test('fight art preload and round readiness', { timeout: 90_000 }, async (t) => {
  const vite = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, ws: false } });
  t.after(() => vite.close());
  await vite.listen();
  const url = `http://127.0.0.1:${vite.httpServer.address().port}`;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
  t.after(() => browser.close());

  async function openGame(t) {
    const page = await browser.newPage();
    t.after(() => page.close());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/src/main.tsx', (route) => route.fulfill({
      contentType: 'application/javascript',
      body: "import '/scripts/fight-assets.fixture.tsx';",
    }));
    await page.goto(url);
    return { page, errors };
  }

  async function start(page) {
    await page.getByRole('button', { name: 'เล่นเครื่องเดียว' }).click();
    await page.locator('.fight-card').nth(0).click();
    await page.locator('.fight-card').nth(1).click();
    await page.getByRole('button', { name: 'เริ่มศึก' }).click();
  }

  await t.test('all 34 fighters preload and a cached round makes no art requests', async (t) => {
    const { page, errors } = await openGame(t);
    const preload = await page.evaluate(async () => {
      const { GAMES } = await import('/src/games/registry.ts');
      const { warmCache } = await import('/src/offline.ts');
      const urls = GAMES.find((game) => game.id === 'fight-duel').preload;
      let progress = 0;
      const ok = await warmCache(urls, (value) => { progress = value; });
      return { urls, ok, progress };
    });
    assert.equal(preload.ok, true);
    assert.equal(preload.progress, 1);
    assert.equal(preload.urls.filter((url) => url.includes('/fighters/idle/')).length, 34);
    assert.equal(preload.urls.filter((url) => url.includes('/fighters/poses/')).length, 34);
    assert.equal(preload.urls.filter((url) => url.includes('/fighters/fx/')).length, 34);
    assert.equal(preload.urls.filter((url) => url.includes('/fight-bg/')).length, 7);
    const requests = [];
    page.on('request', (request) => {
      if (isArt(new URL(request.url()).pathname)) requests.push(request.url());
    });
    await start(page);
    await page.locator('.fight-stage canvas').waitFor();
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  });

  await t.test('delayed invalid art blocks the round, retries once, and recovers', async (t) => {
    const { page, errors } = await openGame(t);
    const wrongSize = await readFile('public/assets/fighters/moon-blade.webp');
    const attempts = [];
    const warnings = [];
    let recovered = false;
    let release;
    const delay = new Promise((resolve) => { release = resolve; });
    t.after(release);
    page.on('console', (message) => {
      if (message.type() === 'warning') warnings.push(message.text());
    });
    await page.route((url) => url.pathname === pose, async (route) => {
      attempts.push(route.request().url());
      if (recovered) return route.continue();
      if (attempts.length === 1) {
        await delay;
        return route.fulfill({ body: wrongSize, contentType: 'image/webp' });
      }
      return route.abort('internetdisconnected');
    });
    await start(page);
    await page.getByRole('progressbar').waitFor({ timeout: 1000 });
    assert.equal(await page.locator('.fight-stage canvas').count(), 0);
    release();
    const retry = page.getByRole('button', { name: 'โหลดใหม่' });
    await retry.waitFor();
    assert.equal(attempts.length, 2);
    assert.match(attempts[1], /fight-art-retry=/);
    assert.ok(warnings.some((message) => message.includes(pose) && message.includes('invalid dimensions')));
    const reloaded = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (isArt(path)) reloaded.push(path);
    });
    recovered = true;
    await retry.click();
    await page.locator('.fight-stage canvas').waitFor();
    assert.deepEqual(reloaded, [pose]);
    assert.deepEqual(errors, []);
  });
});
