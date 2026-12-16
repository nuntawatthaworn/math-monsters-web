import { warmCache } from '../../offline';
import { BACKGROUND_COUNT, FIGHTERS, FIGHTER_IDS, type FighterId } from './fightConfig';
import { FIGHTER_FRAMING, POSE_CELL, fighterIdleBounds, fighterPoseBounds, type FighterPose } from './fighterFraming';
import { FIGHTER_IDLE_FRAME_MS, fighterIdleFrame, IDLE_CELL } from './fighterIdleTiming';

// Bump when replacing the published fighter art at the same paths.
const artUrl = (path: string) => `/assets/${path}?v=1`;
const portraitUrl = (id: FighterId) => artUrl(`fighters/${id}.webp`);


/**
 * จุดปลายอาวุธ/มือที่ปล่อยท่า หน่วยเดียวกับการวาด (กลางเท้า = 0,0; ยังไม่กลับด้าน; ความสูงตัว = -100)
 * คำนวณจากตำแหน่งในภาพ: x = (px - w/2) * 100/640, y = py * 100/640 - 100
 */
export const FIGHTER_ANCHOR: Partial<Record<FighterId, [number, number]>> = {
  'solar-dragon-knight': [54, -95], // ปากมังกร
  'lunar-dragon-mage': [48, -92], // ปากมังกร
  'moon-blade': [11, -48], // มือถือดาบ
  'crimson-warrior': [1, -50], // โกร่งดาบลาวา
  'hell-mage': [25, -69], // มือที่ปล่อยเปลวไฟ
  'storm-ranger': [31, -66], // จุดปล่อยลูกธนูที่คันธนู
  'night-healer': [26, -84], // หัวคทา
  'moon-kitten': [28, -52], // อุ้งเท้ายกประกายจันทร์
};

type ImageRequest = { ready: HTMLImageElement | null; pending: Promise<boolean>; failed: boolean; priority: boolean };
type ArtAsset = { src: string; cell?: number };
const images = new Map<string, ImageRequest>();
const LOAD_LIMIT_MS = 60_000;
const MAX_ACTIVE_LOADS = 3;
const imageQueue: { request: ImageRequest; run: () => Promise<void> }[] = [];
let activeLoads = 0;
let retrySequence = 0;

function drainImageQueue() {
  while (activeLoads < MAX_ACTIVE_LOADS && imageQueue.length) {
    const priorityIndex = imageQueue.findIndex(({ request }) => request.priority);
    const [job] = imageQueue.splice(Math.max(0, priorityIndex), 1);
    activeLoads++;
    void job.run().finally(() => {
      activeLoads--;
      drainImageQueue();
    });
  }
}
// ช่อง idle กว้างกว่าช่องท่าปกติ: ขอบข้าง 80 ขอบบน 160 (ตรงกับ cut_fight_sheet.py)
const FX_CELL = 512;
const FX_FRAME = { basic: 0, skill: 1, ultimate: 2, impact: 3 } as const;
type FightFxFrame = keyof typeof FX_FRAME;
const fxTiles = new Map<string, HTMLCanvasElement>();
const MAX_CACHED_FX_TILES = 24;

const poseUrl = (id: FighterId) => artUrl(`fighters/poses/${id}.webp`);
const idleUrl = (id: FighterId) => artUrl(`fighters/idle/${id}.webp`);
const fxUrl = (id: FighterId) => artUrl(`fighters/fx/${id}.jpg`);
const backgroundUrl = (index: number) => artUrl(`fight-bg/bg${index}.jpg`);
const decodedImage = (src: string) => images.get(src)?.ready ?? null;

const idleAsset = (id: FighterId): ArtAsset => ({ src: idleUrl(id), cell: IDLE_CELL });
const fighterAssets = (id: FighterId): ArtAsset[] => [
  { src: portraitUrl(id) }, { src: poseUrl(id), cell: POSE_CELL },
  idleAsset(id), { src: fxUrl(id), cell: FX_CELL },
];

export const fightArtManifest = {
  fighters: Object.fromEntries(FIGHTER_IDS.map((id) => [id, fighterAssets(id)])),
  backgrounds: Array.from({ length: BACKGROUND_COUNT }, (_, i) => backgroundUrl(i + 1)),
};
export const fightArtUrls = [
  ...Object.values(fightArtManifest.fighters).flat().map(({ src }) => src),
  ...fightArtManifest.backgrounds,
];

async function decodeAsset(response: Response, { src, cell }: ArtAsset, signal: AbortSignal) {
  const blob = await response.blob();
  signal.throwIfAborted();
  const url = URL.createObjectURL(blob);
  const image = new Image();
  const abort = () => image.removeAttribute('src');
  signal.addEventListener('abort', abort, { once: true });
  try {
    image.src = url;
    await image.decode();
    signal.throwIfAborted();
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height || (cell !== undefined && (width !== cell * 4 || height !== cell))) {
      throw new Error(`${src}: invalid dimensions ${width}x${height}`);
    }
    return image;
  } finally {
    signal.removeEventListener('abort', abort);
    URL.revokeObjectURL(url);
  }
}

function requestImage(asset: ArtAsset, priority = false, reload = false): ImageRequest {
  const { src } = asset;
  const existing = images.get(src);
  if (existing && !(priority && existing.failed)) {
    if (priority) existing.priority = true;
    return existing;
  }

  const request: ImageRequest = { ready: null, pending: Promise.resolve(false), failed: false, priority };
  const load = async () => {
    for (const retry of [false, true]) {
      const controller = new AbortController();
      let image: HTMLImageElement | undefined;
      const bypassCache = retry || (reload && existing?.failed);
      const retryUrl = bypassCache ? `${src}&fight-art-retry=${Date.now()}-${++retrySequence}` : src;
      let timer: number | undefined;
      const timeout = new Promise<boolean>((resolve) => {
        timer = window.setTimeout(() => {
          controller.abort();
          resolve(false);
        }, LOAD_LIMIT_MS);
      });
      try {
        const ok = await Promise.race([timeout, warmCache([src], () => {}, {
          retryUrl,
          signal: controller.signal,
          validate: async (response) => {
            try {
              image = await decodeAsset(response, asset, controller.signal);
            } catch (error) {
              if (!controller.signal.aborted) console.warn('Fight art validation failed', src, error);
              throw error;
            }
          },
        })]);
        if (ok && image) {
          request.ready = image;
          return true;
        }
      } finally {
        window.clearTimeout(timer);
      }
    }
    request.failed = true;
    return false;
  };
  request.pending = new Promise<boolean>((resolve, reject) => {
    imageQueue.push({ request, run: () => load().then(resolve, reject) });
  });
  images.set(src, request);
  drainImageQueue();
  return request;
}

export type FightArtProgress = { completed: number; total: number; failed: string[] };

export async function prepareFightArt(
  fighters: readonly FighterId[],
  background: number,
  { reload = false, onProgress }: { reload?: boolean; onProgress?: (progress: FightArtProgress) => void } = {},
) {
  const assets = [
    { src: backgroundUrl(background) },
    ...[...new Set(fighters)].flatMap(fighterAssets),
  ];
  let completed = 0;
  const failed: string[] = [];
  const report = () => onProgress?.({ completed, total: assets.length, failed: [...failed] });
  report();
  await Promise.all(assets.map(async (asset) => {
    if (!(await requestImage(asset, true, reload).pending)) failed.push(asset.src);
    completed++;
    report();
  }));
  return failed;
}

export async function prepareFighterIdle(id: FighterId, onRetrySettled: () => void) {
  await Promise.all([
    requestImage({ src: poseUrl(id), cell: POSE_CELL }).pending,
    loadFighterPortrait(id),
  ]);
  onRetrySettled();
}

export function loadFighterIdle(id: FighterId) {
  return requestImage(idleAsset(id)).pending;
}

export function loadFighterPortrait(id: FighterId) {
  return requestImage({ src: portraitUrl(id) }).pending;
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
  angle = 0,
): boolean {
  if (alpha <= 0) return Boolean(decodedImage(fxUrl(id)));
  const tile = transparentFxTile(id, effect);
  if (!tile) return false;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(direction, 1);
  if (angle) ctx.rotate(angle);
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
  if (!idle && !sheet && !png) return;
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
