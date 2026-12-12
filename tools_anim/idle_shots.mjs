// Contact sheets of the idle pose: node tools_anim/idle_shots.mjs  (vite dev must be on :5174)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = 'http://localhost:5174';
const OUT = 'docs/idle/fx-shots';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'idle-'))}`, `${BASE}/tools_anim/idle_preview.html?count=0`]);
let page;
for (let i = 0; i < 60 && !page; i++) {
  await sleep(500);
  const list = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).catch(() => []);
  page = list.find((t) => t.type === 'page' && t.url.startsWith(BASE));
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let next = 0;
const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m); };
const run = (expression) => new Promise((resolve, reject) => {
  waiting.set(++next, (m) => (m.result.exceptionDetails ? reject(new Error(JSON.stringify(m.result.exceptionDetails))) : resolve(m.result.result.value)));
  ws.send(JSON.stringify({ id: next, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});

// Same placement as idle_preview.html, with one row of all four frames per fighter.
const sheets = await run(`(async () => {
  const art = await import('/src/games/fight/fighterArt.ts');
  const { FIGHTER_IDS } = await import('/src/games/fight/fightConfig.ts');
  const framing = await import('/src/games/fight/fighterFraming.ts');
  const { FIGHTER_IDLE_FRAME_MS, IDLE_CELL, IDLE_FRAME_COUNT } = await import('/src/games/fight/fighterIdleTiming.ts');
  const missing = [];
  for (const id of FIGHTER_IDS) if (!(await art.loadFighterIdle(id))) missing.push(id);
  if (missing.length) throw new Error('no idle art: ' + missing);
  const W = 480, H = 460, unit = 0.49, out = [];
  const cell = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cell.getContext('2d');
  for (let s = 0; s * 3 < FIGHTER_IDS.length; s++) {
    const sheet = Object.assign(document.createElement('canvas'), { width: W * IDLE_FRAME_COUNT, height: H * 3 });
    const g = sheet.getContext('2d');
    g.fillStyle = '#1c1729'; g.fillRect(0, 0, sheet.width, sheet.height);
    FIGHTER_IDS.slice(s * 3, s * 3 + 3).forEach((id, row) => {
      const natural = framing.fighterIdleBounds(id, framing.FIGHTER_FRAMING[id].stature);
      const height = unit * framing.POSE_CELL / natural.width;
      const x = (W - IDLE_CELL * unit) / 2 - natural.x * height + 80 * unit;
      g.fillStyle = '#fff'; g.font = '16px sans-serif';
      for (let frame = 0; frame < IDLE_FRAME_COUNT; frame++) {
        const t = frame * FIGHTER_IDLE_FRAME_MS[id];
        c.clearRect(0, 0, W, H);
        art.drawFighter(c, id, x, H - 26, height, t, false, 'idle');
        g.drawImage(cell, frame * W, row * H);
        g.fillText(id + ' · frame ' + frame + ' · ' + t + ' ms', frame * W + 8, row * H + 20);
      }
    });
    out.push(sheet.toDataURL('image/jpeg', 0.9));
  }
  return out;
})()`);

mkdirSync(OUT, { recursive: true });
sheets.forEach((url, i) => writeFileSync(`${OUT}/p${String(i + 1).padStart(2, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64')));
console.log('wrote', sheets.length, 'sheets');
edge.kill();
process.exit(0);
