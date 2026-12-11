import { FIGHTERS, FIGHTER_IDS, type FighterId } from './fightConfig';
import { FIGHTER_FRAMING } from './fighterFraming';

// ชื่อไฟล์ตรงกับ id ในเกม รวมถึง hell-mage ที่ใช้ id เดิม
export const FIGHTER_PNG = Object.fromEntries(
  FIGHTER_IDS.map((id) => [id, `/assets/fighters/${id}.webp`]),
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
const images = new Map<string, HTMLImageElement>();
const POSE_CELL = 640;
const FX_CELL = 512;
const POSE_FRAME = { idle: 0, attack: 1, skill: 2, hurt: 3 } as const;
const FX_FRAME = { basic: 0, skill: 1, ultimate: 2, impact: 3 } as const;
export type FighterPose = keyof typeof POSE_FRAME;
type FightFxFrame = keyof typeof FX_FRAME;
const fxTiles = new Map<string, HTMLCanvasElement>();
const MAX_CACHED_FX_TILES = 24;

/** รูปที่โหลดเสร็จแล้วเท่านั้น; ยังไม่เสร็จหรือพังคืน null */
function loadedImage(src: string, retry = false): HTMLImageElement | null {
  let img = images.get(src);
  if (!img || (retry && img.complete && img.naturalWidth === 0)) {
    img = new Image();
    img.src = src;
    images.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function loadedFighterImage(id: FighterId): HTMLImageElement | null {
  const src = FIGHTER_PNG[id];
  return src ? loadedImage(src) : null;
}

function loadedStrip(id: FighterId, kind: 'poses' | 'fx', retry = false) {
  const cell = kind === 'poses' ? POSE_CELL : FX_CELL;
  const img = loadedImage(`/assets/fighters/${kind}/${id}.${kind === 'poses' ? 'webp' : 'jpg'}`, retry);
  return img?.naturalWidth === 4 * cell && img.naturalHeight === cell ? img : null;
}

export function preloadFightArt(id: FighterId) {
  loadedFighterImage(id);
  loadedStrip(id, 'poses', true);
  loadedStrip(id, 'fx', true);
}

function transparentFxTile(id: FighterId, effect: FightFxFrame) {
  const key = `${id}:${effect}`;
  const cached = fxTiles.get(key);
  if (cached) return cached;
  const img = loadedStrip(id, 'fx');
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
  if (alpha <= 0) return Boolean(loadedStrip(id, 'fx'));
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
  const sheet = pose === undefined ? null : loadedStrip(id, 'poses');
  const png = sheet ? null : loadedFighterImage(id);
  ctx.save();
  ctx.translate(x, footY);
  if (flip) ctx.scale(-1, 1);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;

  const paint = () => {
    if (sheet && pose !== undefined) {
      const frame = POSE_FRAME[pose];
      const [left, top, right, bottom, bodyX, head, foot] = framing.frames[frame];
      const scale = bodyHeight / (foot - head);
      const width = right - left;
      const height = bottom - top;
      ctx.drawImage(sheet, frame * POSE_CELL + left, top, width, height,
        (left - bodyX) * scale, (top - foot) * scale, width * scale, height * scale);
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
  if (flash > 0) {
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
