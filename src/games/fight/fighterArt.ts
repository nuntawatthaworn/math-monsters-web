import { FIGHTERS, FIGHTER_IDS, type FighterId } from './fightConfig';
import { FIGHTER_FRAMING, POSE_CELL, fighterIdleBounds, fighterPoseBounds, type FighterPose } from './fighterFraming';
import { FIGHTER_IDLE_FRAME_MS, fighterIdleFrame, IDLE_CELL } from './fighterIdleTiming';

const portraitUrl = (id: FighterId) => `/assets/fighters/${id}.webp`;

// ชื่อไฟล์ตรงกับ id ในเกม รวมถึง hell-mage ที่ใช้ id เดิม
export const FIGHTER_PNG = Object.fromEntries(
  FIGHTER_IDS.map((id) => [id, portraitUrl(id)]),
) as Partial<Record<FighterId, string>>;

/**
 * จุดปลายอาวุธ/มือที่ปล่อยท่า หน่วยเดียวกับการวาด (กลางเท้า = 0,0; ยังไม่กลับด้าน; ความสูงตัว = -100)
 * คำนวณจากตำแหน่งในภาพ: x = (px - w/2) * 100/640, y = py * 100/640 - 100
 */
export const FIGHTER_ANCHOR: Partial<Record<FighterId, [number, number]>> = {
  'moon-blade': [11, -48], // มือถือดาบ
  'crimson-warrior': [1, -50], // โกร่งดาบลาวา
  'hell-mage': [25, -69], // มือที่ปล่อยเปลวไฟ
  'storm-ranger': [31, -66], // จุดปล่อยลูกธนูที่คันธนู
  'night-healer': [26, -84], // หัวคทา
};

const BODY = '#120c1f';
type ImageRequest = { ready: HTMLImageElement | null; pending: Promise<boolean> };
type ArtAsset = { src: string; cell?: number };
const images = new Map<string, ImageRequest>();
const LOAD_LIMIT_MS = 8000;
// ช่อง idle กว้างกว่าช่องท่าปกติ: ขอบข้าง 80 ขอบบน 160 (ตรงกับ cut_fight_sheet.py)
const FX_CELL = 512;
const FX_FRAME = { basic: 0, skill: 1, ultimate: 2, impact: 3 } as const;
type FightFxFrame = keyof typeof FX_FRAME;
const fxTiles = new Map<string, HTMLCanvasElement>();
const MAX_CACHED_FX_TILES = 24;

const poseUrl = (id: FighterId) => `/assets/fighters/poses/${id}.webp`;
const idleUrl = (id: FighterId) => `/assets/fighters/idle/${id}.webp`;
const fxUrl = (id: FighterId) => `/assets/fighters/fx/${id}.jpg`;
const backgroundUrl = (index: number) => `/assets/fight-bg/bg${index}.jpg`;
const decodedImage = (src: string) => images.get(src)?.ready ?? null;

function requestImage({ src, cell }: ArtAsset, retry = false): ImageRequest {
  const existing = images.get(src);
  if (existing && !retry) return existing;

  const image = new Image();
  const request: ImageRequest = { ready: null, pending: Promise.resolve(false) };
  request.pending = new Promise<boolean>((resolve) => {
    let settled = false;
    const timeout = window.setTimeout(() => finish(false), LOAD_LIMIT_MS);
    function finish(ok: boolean) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (ok) request.ready = image;
      else image.removeAttribute('src');
      resolve(ok);
    }

    // A separate cache key lets the retry skip an invalid response cached under the original URL.
    image.src = retry ? `${src}?fight-art-retry=1` : src;
    void image.decode().then(
      () => finish(image.naturalWidth > 0 && (cell === undefined || (image.naturalWidth === cell * 4 && image.naturalHeight === cell))),
      () => finish(false),
    );
  });
  images.set(src, request);
  return request;
}

async function prepareAssets(assets: readonly ArtAsset[], onRetrySettled?: () => void, waitForRetry = false) {
  await Promise.all(assets.map(async (asset) => {
    const request = requestImage(asset);
    if (await request.pending) return;
    const retry = images.get(asset.src) === request ? requestImage(asset, true) : images.get(asset.src);
    if (onRetrySettled && retry) void retry.pending.then(onRetrySettled);
    if (waitForRetry) await retry?.pending;
  }));
}

export function prepareFightArt(fighters: readonly FighterId[], background: number, { waitForRetry = false } = {}) {
  const uniqueFighters = [...new Set(fighters)];
  // Idle art is optional and can appear as soon as it decodes, even after the fight starts.
  for (const id of uniqueFighters) void loadFighterIdle(id);
  return prepareAssets([
    { src: backgroundUrl(background) },
    ...uniqueFighters.flatMap((id) => [
      { src: portraitUrl(id) }, { src: poseUrl(id), cell: POSE_CELL }, { src: fxUrl(id), cell: FX_CELL },
    ]),
  ], undefined, waitForRetry);
}

export function prepareFighterIdle(id: FighterId, onRetrySettled: () => void) {
  return prepareAssets([{ src: poseUrl(id), cell: POSE_CELL }, { src: portraitUrl(id) }], onRetrySettled);
}

export function loadFighterIdle(id: FighterId) {
  const asset = { src: idleUrl(id), cell: IDLE_CELL };
  // ครั้งก่อนอาจโหลดพลาดชั่วคราว: ลองใหม่หนึ่งครั้งแทนการค้างเป็นภาพนิ่ง
  const first = requestImage(asset);
  // คนเรียกพร้อมกันต้องใช้การลองใหม่ตัวเดียวกัน ไม่งั้นตัวหลังทับตัวที่โหลดสำเร็จ
  return first.pending.then((ok) => ok || (images.get(asset.src) === first ? requestImage(asset, true) : images.get(asset.src)!).pending);
}

export function animateFighterIdle(id: FighterId, draw: (now: number) => void) {
  const frameMs = FIGHTER_IDLE_FRAME_MS[id];
  let timeout: number;
  let lastFrame = -1;

  function tick() {
    const now = performance.now();
    const frame = fighterIdleFrame(id, now, false);
    if (frame !== lastFrame) {
      lastFrame = frame;
      draw(now);
    }
    timeout = window.setTimeout(tick, Math.ceil(frameMs - now % frameMs));
  }

  tick();
  return () => window.clearTimeout(timeout);
}

export function loadedFightBackground(background: number) {
  return decodedImage(backgroundUrl(background));
}

function transparentFxTile(id: FighterId, effect: FightFxFrame) {
  const key = `${id}:${effect}`;
  const cached = fxTiles.get(key);
  if (cached) return cached;
  const img = decodedImage(fxUrl(id));
  if (!img) return null;

  const tile = document.createElement('canvas');
  tile.width = tile.height = FX_CELL;
  const ctx = tile.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, FX_FRAME[effect] * FX_CELL, 0, FX_CELL, FX_CELL, 0, 0, FX_CELL, FX_CELL);
  const pixels = ctx.getImageData(0, 0, FX_CELL, FX_CELL);
  const rgba = pixels.data;
  // Derive coverage from the strongest channel and recover the color from the black matte.
  for (let i = 0; i < rgba.length; i += 4) {
    const peak = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
    rgba[i + 3] = Math.min(255, Math.max(0, (peak - 14) * 1.7));
    if (rgba[i + 3] === 0) continue;
    const unmatte = 255 / peak;
    rgba[i] *= unmatte;
    rgba[i + 1] *= unmatte;
    rgba[i + 2] *= unmatte;
  }
  ctx.putImageData(pixels, 0, 0);
  if (fxTiles.size >= MAX_CACHED_FX_TILES) {
    const oldest = fxTiles.keys().next();
    if (!oldest.done) fxTiles.delete(oldest.value);
  }
  fxTiles.set(key, tile);
  return tile;
}

export function drawFightFxArt(
  ctx: CanvasRenderingContext2D, id: FighterId, effect: FightFxFrame,
  x: number, y: number, width: number, height: number, direction: number, alpha: number,
): boolean {
  if (alpha <= 0) return Boolean(decodedImage(fxUrl(id)));
  const tile = transparentFxTile(id, effect);
  if (!tile) return false;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(direction, 1);
  ctx.drawImage(tile, -width / 2, -height / 2, width, height);
  ctx.restore();
  return true;
}

/** วาดตัวละครหันขวาตามค่าเริ่มต้น; x กลางตัว, footY เท้า, height ความสูงเป็น px ของ canvas */
export function drawFighter(
  ctx: CanvasRenderingContext2D,
  id: FighterId,
  x: number,
  footY: number,
  height: number,
  now: number,
  flip: boolean,
  pose?: FighterPose,
  flash = 0,
) {
  const { color } = FIGHTERS[id];
  const framing = FIGHTER_FRAMING[id];
  const bodyHeight = pose === undefined ? height : height * framing.stature;
  const idle = pose === 'idle' ? decodedImage(idleUrl(id)) : null;
  const sheet = idle || pose === undefined ? null : decodedImage(poseUrl(id));
  const png = idle || sheet ? null : decodedImage(portraitUrl(id));
  ctx.save();
  ctx.translate(x, footY);
  if (flip) ctx.scale(-1, 1);
  if (idle) {
    const bounds = fighterIdleBounds(id, bodyHeight);
    const unit = bounds.width / POSE_CELL;
    const sourceX = fighterIdleFrame(id, now, flip) * IDLE_CELL;
    ctx.shadowBlur = 0;
    ctx.drawImage(idle, sourceX, 0, IDLE_CELL, IDLE_CELL,
      bounds.x - 80 * unit, bounds.y - 160 * unit, IDLE_CELL * unit, IDLE_CELL * unit);
    ctx.restore();
    return;
  }
  ctx.shadowColor = color;
  ctx.shadowBlur = pose === 'idle' ? 0 : 16;

  const paint = () => {
    if (sheet && pose !== undefined) {
      const { source, x, y, width, height } = fighterPoseBounds(id, pose, bodyHeight);
      ctx.drawImage(sheet, source.x, source.y, source.width, source.height, x, y, width, height);
      return;
    }
    if (png) {
      const width = bodyHeight * png.naturalWidth / png.naturalHeight;
      ctx.drawImage(png, -width / 2, -bodyHeight, width, bodyHeight);
      return;
    }
    ctx.save();
    ctx.scale(bodyHeight / 100, bodyHeight / 100);
    silhouette(ctx, id, color, now);
    ctx.restore();
  };
  paint();
  if (pose !== 'idle' && flash > 0) {
    ctx.globalAlpha *= flash;
    ctx.shadowBlur = 0;
    ctx.filter = 'brightness(0) invert(1)';
    paint();
  }
  ctx.restore();
}

function poly(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [px, py] of pts.slice(1)) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function head(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function line(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [px, py] of pts.slice(1)) ctx.lineTo(px, py);
  ctx.stroke();
}

function silhouette(ctx: CanvasRenderingContext2D, id: FighterId, color: string, now: number) {
  ctx.fillStyle = BODY;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (id) {
    case 'moon-blade': {
      poly(ctx, [[-14, -72], [14, -72], [20, 0], [-20, 0]]);
      head(ctx, 0, -82, 8);
      line(ctx, [[-8, -86], [-18, -92], [-14, -100]]);
      line(ctx, [[8, -86], [18, -92], [14, -100]]);
      line(ctx, [[18, -40], [30, -66]]);
      ctx.beginPath();
      ctx.arc(46, -66, 34, -2.3, -0.8);
      ctx.arc(58, -66, 28, -0.8, -2.3, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }
    case 'hell-mage': {
      poly(ctx, [[-10, -78], [10, -78], [22, 0], [-22, 0]]);
      poly(ctx, [[0, -104], [-13, -80], [13, -80]]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-3.5, -90, 1.5, 0, Math.PI * 2);
      ctx.arc(3.5, -90, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      line(ctx, [[-22, -2], [-27, -96]]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-27, -100, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'storm-ranger': {
      poly(ctx, [[-8, -70], [8, -70], [12, 0], [-12, 0]]);
      head(ctx, 0, -80, 8);
      line(ctx, [[-6, -86], [-15, -96]]);
      line(ctx, [[6, -86], [15, -96]]);
      ctx.beginPath();
      ctx.arc(12, -60, 34, -1.0, 1.0);
      ctx.stroke();
      line(ctx, [[30.4, -88.7], [30.4, -31.3]]);
      line(ctx, [[30, -60], [72, -60]]);
      ctx.fillStyle = color;
      poly(ctx, [[72, -60], [64, -64], [64, -56]]);
      break;
    }
    case 'night-healer': {
      const span = 1 + 0.12 * Math.sin(now / 180);
      ctx.fillStyle = BODY;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 6, -68);
        ctx.quadraticCurveTo(s * 44 * span + s * 10, -112, s * 50 * span, -64);
        ctx.quadraticCurveTo(s * 30 * span, -52, s * 8, -40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      poly(ctx, [[-9, -70], [9, -70], [14, 0], [-14, 0]]);
      head(ctx, 0, -80, 8);
      poly(ctx, [[-6, -86], [-4, -94], [0, -89], [4, -94], [6, -86]]);
      line(ctx, [[20, 0], [20, -94]]);
      line(ctx, [[14, -86], [26, -86]]);
      ctx.beginPath();
      ctx.arc(20, -98, 5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default: {
      poly(ctx, [[-12, -72], [12, -72], [25, -39], [14, -35], [10, -53], [12, -24],
        [23, 0], [9, 0], [0, -20], [-9, 0], [-23, 0], [-14, -24], [-14, -53], [-22, -35], [-30, -41]]);
      head(ctx, 2, -84, 11);
      line(ctx, [[5, -85], [13, -85]]);
      break;
    }
  }
}
