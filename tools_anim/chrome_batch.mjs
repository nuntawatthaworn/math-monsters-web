/**
 * Automated Real-Chrome CDP Sprite Sheet Generator for Math Monsters Web.
 * Connects to the user's running Google Chrome via DevToolsActivePort (chrome://inspect/#remote-debugging),
 * uploads each pending monster's WebP reference to https://gemini.google.com/app, generates a style-locked 2x2 sprite sheet,
 * captures the clean high-res output, runs process_sheet.py, and rebuilds dist/.
 *
 * Usage:
 *   node tools_anim/chrome_batch.mjs --limit 3
 *   node tools_anim/chrome_batch.mjs --all
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { execFileSync, execSync, spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const SPECS_PATH = path.join(ROOT, 'tools_anim', 'animation_specs.json');
const PROFILES_PATH = path.join(ROOT, 'shared', 'anim_profiles.json');
const SHEETS_PATH = path.join(ROOT, 'shared', 'spriteSheets.json');
const DONE_DIR = path.join(ROOT, 'tools_anim', 'done');
fs.mkdirSync(DONE_DIR, { recursive: true });

function parseArgs() {
  const args = process.argv.slice(2);
  let limit = 3;
  const keys = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit' && args[i + 1]) {
      limit = Number(args[++i]);
    } else if (args[i] === '--all') {
      limit = 999;
    } else if (!args[i].startsWith('--')) {
      keys.push(args[i]);
    }
  }
  return { limit, keys };
}

function checkPortOpen(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/json/version`, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data).webSocketDebuggerUrl || `http://127.0.0.1:${port}`);
        } catch {
          resolve(`http://127.0.0.1:${port}`);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(null);
    });
  });
}

async function ensureDedicatedChrome() {
  const port = 9223;
  let ws = await checkPortOpen(port);
  if (ws) return ws;

  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
  ];
  const chromeExe = candidates.find((p) => fs.existsSync(p));
  if (!chromeExe) throw new Error('Google Chrome executable not found!');

  const profileDir = path.join(ROOT, 'tools_anim', 'chrome_profile');
  fs.mkdirSync(profileDir, { recursive: true });

  console.log(`Launching dedicated real Google Chrome window (port ${port})...`);
  const child = spawn(
    chromeExe,
    [
      `--user-data-dir=${profileDir}`,
      `--remote-debugging-port=${port}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1600,980',
      'https://gemini.google.com/app',
    ],
    { detached: true, stdio: 'ignore' }
  );
  child.unref();

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    ws = await checkPortOpen(port);
    if (ws) return ws;
  }
  throw new Error('Timed out waiting for dedicated Chrome on port 9223');
}

function pickKeyColor(referencePath) {
  const out = execFileSync('python', [path.join(ROOT, 'tools_anim', 'pick_key_color.py'), referencePath], {
    encoding: 'utf8',
  }).trim();
  return out || 'green';
}

function buildStrictPrompt(key, spec, anatomyNote, keyColor) {
  const colorMap = {
    green: { hex: '#00FF00', name: 'SOLID BRIGHT GREEN (#00FF00)' },
    blue: { hex: '#0000FF', name: 'SOLID BRIGHT BLUE (#0000FF)' },
    red: { hex: '#FF0000', name: 'SOLID BRIGHT RED (#FF0000)' },
  };
  const c = colorMap[keyColor] || colorMap.green;
  const [f1, f2, f3, f4] = spec.frames;

  return [
    `Create a 2D game animation sprite sheet based STRICTLY on the attached reference monster image (${key}).`,
    `CRITICAL STYLE & ANATOMY LOCK:`,
    `- Keep the EXACT same sleek anime-painted illustration style, thin clean linework, soft luminous cel-shading, exact face/eyes, colors, markings, and proportions as the attached reference image (NO cartoon restyling, NO thick black outlines!).`,
    `- Anatomy check (${anatomyNote || spec.theme}): Preserve the EXACT number of legs/paws/hooves/wings/fins/horns/tails shown in the reference image in EVERY SINGLE ONE of the 4 frames (never omit, merge, or cut off any legs or limbs!).`,
    `- Keep ALL 4 frames facing the EXACT same direction as the reference image, with identical body size and position across all 4 quadrants.`,
    `- Output a single 16:9 high-resolution image arranged as a clean 2x2 grid (4 equal quadrants, 2 columns x 2 rows) on a COMPLETELY FLAT, UNIFORM ${c.name} CHROMA-KEY BACKGROUND (${c.hex}).`,
    `- ZERO grid lines, ZERO crosshair lines, ZERO borders, ZERO text, ZERO background shadows.`,
    `4-frame smooth living animation loop (${spec.theme}):`,
    `- Top-Left (Frame 1): ${f1}`,
    `- Top-Right (Frame 2): ${f2}`,
    `- Bottom-Left (Frame 3): ${f3}`,
    `- Bottom-Right (Frame 4): ${f4}`,
  ].join(' ');
}

async function attachImageInGemini(page, referencePath) {
  // Method 1: Paste WebP directly into the rich-textarea prompt box via Clipboard/DataTransfer!
  // This works reliably on Gemini regardless of UI language and avoids any OS file dialog!
  const b64 = fs.readFileSync(referencePath).toString('base64');
  const fileName = path.basename(referencePath);

  const textbox = page.locator('div[contenteditable="true"], rich-textarea div[role="textbox"], textarea').first();
  await textbox.waitFor({ state: 'visible', timeout: 25000 });
  await textbox.click();

  await textbox.evaluate(
    async (el, { b64Data, name }) => {
      const bin = atob(b64Data);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const file = new File([arr], name, { type: 'image/webp' });
      const dt = new DataTransfer();
      dt.items.add(file);
      const evt = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt,
      });
      el.dispatchEvent(evt);
    },
    { b64Data: b64, name: fileName }
  );

  // Wait up to 8s to verify attachment preview chip/thumbnail appeared
  try {
    await page.waitForFunction(
      () => {
        const imgs = Array.from(document.querySelectorAll('uploader-file-preview img, .file-preview img, button[aria-label*="ลบ"], button[aria-label*="Remove"], img[src^="blob:"], img[src^="data:"]'));
        return imgs.length > 0;
      },
      { timeout: 8000 }
    );
    return;
  } catch {
    console.log('  [info] Paste fallback to + Upload button...');
  }

  // Fallback Method 2: Click "+" button -> Upload files via filechooser
  const plusBtn = page
    .locator('button[aria-label*="อัปโหลด"], button[aria-label*="Upload"], button[aria-label*="Add"]')
    .first();
  await plusBtn.click();
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 10000 }),
    page
      .locator('text=/อัปโหลดไฟล์|Upload files|อัปโหลดรูปภาพ/i')
      .first()
      .click(),
  ]);
  await fc.setFiles(referencePath);
  await page.waitForTimeout(2500);
}

async function generateOne(page, key, spec, anatomyNote) {
  const referencePath = path.join(ROOT, 'public', 'assets', 'monsters', spec.reference ?? `${key}.webp`);
  if (!fs.existsSync(referencePath)) {
    console.log(`[skip] Missing reference image: ${referencePath}`);
    return false;
  }

  const keyColor = pickKeyColor(referencePath);
  const prompt = buildStrictPrompt(key, spec, anatomyNote, keyColor);
  console.log(`\n=== Generating ${key} (keyColor=${keyColor}, fps=${spec.fps}) ===`);

  // Fresh chat per monster so context never bleeds or degrades!
  await page.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.setViewportSize({ width: 1600, height: 960 });
  await page.waitForTimeout(2200);

  // Check if signed in (wait up to 10 minutes on first run so user can comfortably log in once!)
  const isSignedOut = async () => {
    const url = page.url();
    if (url.includes('accounts.google.com')) return true;
    const n = await page.locator('a[href*="ServiceLogin"], a[aria-label="Sign in"], a[aria-label="ลงชื่อเข้าใช้"]').count().catch(() => 0);
    return n > 0;
  };

  if (await isSignedOut()) {
    console.log('[AUTH_REQUIRED] Please sign in to Google Gemini in the newly opened Chrome window! Waiting up to 10 minutes...');
    const deadline = Date.now() + 10 * 60 * 1000;
    while (Date.now() < deadline) {
      await page.waitForTimeout(2500);
      if (!(await isSignedOut()) && page.url().includes('gemini.google.com')) {
        console.log('  [OK] Signed in detected! Proceeding automatically...');
        break;
      }
    }
    await page.waitForTimeout(3000);
  }

  await attachImageInGemini(page, referencePath);
  await page.waitForTimeout(1500);

  const textbox = page.locator('div[contenteditable="true"], rich-textarea div[role="textbox"]').first();
  await textbox.click();
  await textbox.fill(prompt);
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');

  console.log('  Waiting for Gemini to generate 2x2 sprite sheet...');
  // Wait for generated image inside model-response (naturalWidth >= 500)
  const imgHandle = await page.waitForFunction(
    () => {
      const candidates = Array.from(
        document.querySelectorAll('model-response img, single-image img, generated-image img')
      );
      for (const img of candidates) {
        if (img.complete && img.naturalWidth >= 500 && img.naturalHeight >= 300) {
          const r = img.getBoundingClientRect();
          if (r.width >= 200 && r.height >= 120) return img;
        }
      }
      return null;
    },
    { timeout: 150000, polling: 1500 }
  );

  // Let image finish settling & crisp rendering
  await page.waitForTimeout(2000);

  // Click generated image to open full-screen lightbox for maximum 1600x960 crispness!
  await imgHandle.asElement().click();
  await page.waitForTimeout(1800);

  const shotPath = path.join(DONE_DIR, `${key}_chrome_shot.png`);
  await page.screenshot({ path: shotPath, type: 'png' });

  // Close lightbox cleanly
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(500);

  // Process into transparent 4-frame strip & register in shared/spriteSheets.json
  const pyArgs = [
    path.join(ROOT, 'tools_anim', 'process_sheet.py'),
    key,
    shotPath,
    '--fps',
    String(spec.fps || 4.5),
    '--key-mode',
    keyColor,
    '--auto-crop-bg',
  ];
  if (keyColor === 'red' || keyColor === 'blue') {
    pyArgs.push('--flood-fill');
  }
  const pyOut = execFileSync('python', pyArgs, { encoding: 'utf8' }).trim();
  console.log('  ' + pyOut);
  return true;
}

async function main() {
  const { limit, keys } = parseArgs();
  const specs = JSON.parse(fs.readFileSync(SPECS_PATH, 'utf8'));
  const profiles = JSON.parse(fs.readFileSync(PROFILES_PATH, 'utf8'));
  const doneSheets = fs.existsSync(SHEETS_PATH)
    ? JSON.parse(fs.readFileSync(SHEETS_PATH, 'utf8'))
    : {};

  let targets = keys.length > 0 ? keys : Object.keys(specs).filter((k) => !doneSheets[k]);
  targets = targets.slice(0, limit);

  if (targets.length === 0) {
    console.log('All monster sprite sheets are already completed!');
    return;
  }

  const wsEndpoint = await ensureDedicatedChrome();
  console.log(`Connected to dedicated Chrome via ${wsEndpoint}`);

  const browser = await chromium.connectOverCDP(wsEndpoint, { timeout: 30000 });
  const context = browser.contexts()[0];
  const pages = context.pages();
  const page = pages.find((p) => p.url().includes('gemini.google.com')) || pages[0] || (await context.newPage());

  let completed = 0;
  try {
    for (const key of targets) {
      const spec = specs[key];
      if (!spec) continue;
      const [monsterName, stageStr] = key.split('_Stage');
      const stageIdx = Number(stageStr) - 1;
      const note = profiles[monsterName]?.[stageIdx]?.note || '';

      try {
        const ok = await generateOne(page, key, spec, note);
        if (ok) {
          completed++;
          if (completed % 3 === 0) {
            console.log('  [build] Updating production web bundle...');
            execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
          }
        }
      } catch (err) {
        console.error(`  [error] Failed on ${key}:`, err.message || err);
        await page.waitForTimeout(4000);
      }
    }

    if (completed > 0) {
      console.log('\n[build] Final npm run build...');
      execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    }
    console.log(`\nBatch finished! Completed ${completed}/${targets.length} sheets.`);
  } finally {
    // Do NOT call browser.close() on connectOverCDP, because Browser.close closes the user's dedicated Chrome window!
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
