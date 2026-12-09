import { useEffect, useRef } from 'react';
import { getCachedImage } from '../../engine/monsterEngine';

export const TUG_FIELD = '/assets/arena/school-tug-of-war-field.webp';
const ART = '/assets/arena/school-tug-of-war-';
const ARENA_FIELD = `${ART}field-clear-sky.webp`;
const WIDTH = 960;
const HEIGHT = 540;
// แถบนักกีฬาและเชือก (เฟรม 864×152): ค่าเดียวที่ควบคุมตำแหน่งแนวตั้ง เท้าอยู่ที่ MATCH_TOP + 146 หัวสูงสุดประมาณ MATCH_TOP + 8
// ลดลงมาให้ใช้หญ้าด้านล่าง ปลายเท้าไม่เกิน 540 และการ์ดรูปโจทย์ (tug-of-war.css) ต้องอยู่เหนือหัวที่ MATCH_TOP + 8
const MATCH_TOP = 356;
const MATCH_SPRITES = `${ART}match-compact.webp`;
const CHEERLEADER_SPRITES = '/assets/arena/school-cheerleader-dance.webp?v=5';
const VICTORY_SPRITES = `${ART}victory-lineup.webp`;
const VICTORY_CROUCH = `${ART}victory-crouch.webp`;
const VICTORY_LAND = `${ART}victory-land.webp`;
const VICTORY_ROWS = 2;
const VICTORY_WINNERS = 4;
const BANANA_EFFECT_MS = 2_200;
const BANANA_FRAME_END_MS = [230, 510, 820, BANANA_EFFECT_MS];
const BANANA_SHEETS = {
  blue: `${ART}banana-slip-blue.webp`,
  red: `${ART}banana-slip-red.webp`,
};
const FLAG_COLORS = ['#fa514f', '#ffe35c', '#3fa5ef', '#42cf69', '#ff72b8'];
const FIREWORKS = [
  { x: 155, y: 128, start: 0, radius: 105, gold: false },
  { x: 805, y: 128, start: 0.14, radius: 105, gold: false },
  { x: 233, y: 175, start: 0.65, radius: 75, gold: true },
  { x: 727, y: 175, start: 0.78, radius: 75, gold: true },
  { x: 99, y: 176, start: 1.30, radius: 73, gold: true },
  { x: 861, y: 176, start: 1.45, radius: 73, gold: true },
  { x: 175, y: 120, start: 2.05, radius: 115, gold: false },
  { x: 785, y: 120, start: 2.17, radius: 115, gold: false },
];
const FIREWORK_SPARKS = Array.from({ length: 72 }, (_, i) => ({
  angle: (i + 0.25 * Math.sin(i * 14.7)) * Math.PI * 2 / 72,
  reach: 0.62 + 0.37 * ((i * 43 % 71) / 71),
  trail: 0.42 + 0.26 * ((i * 29 % 67) / 67),
}));
const FRAME_COUNT = 96;
const PULL_FRAME_MS = 11;
const AMBIENT_FRAME_MS = 16;
const MAX_FRAME_DELTA_MS = 64;
const ATLAS_COLUMNS = 8;
const ATLAS_ROWS = Math.ceil(FRAME_COUNT * 2 / ATLAS_COLUMNS);
const CHEER_FRAMES = 6;
const STAND_ROWS = [
  { count: 6, y: 216, size: 65, x: 328, gap: 61, left: 270 },
  { count: 7, y: 252, size: 70, x: 279, gap: 67, left: 230 },
  { count: 7, y: 288, size: 75, x: 251, gap: 76, left: 191 },
];
const SPECTATORS = STAND_ROWS.reduce((sum, row) => sum + row.count, 0);
const DANCE_POSES = 4;
const CHEER_FORMATION = [
  { x: 148, feet: 468, size: 178, dancer: 3 },
  { x: 812, feet: 468, size: 178, dancer: 4 },
  { x: 307, feet: 488, size: 192, dancer: 1 },
  { x: 653, feet: 488, size: 192, dancer: 2 },
  { x: 480, feet: 506, size: 215, dancer: 0 },
];

function drawCheerleaders(ctx: CanvasRenderingContext2D, sprites: HTMLImageElement, seconds: number, reduced: boolean) {
  const frameSize = sprites.naturalWidth / DANCE_POSES;
  const beat = seconds * (reduced ? 3.2 : 4.2);
  const pose = Math.floor(beat) % DANCE_POSES;
  const lift = reduced ? 0 : Math.sin(Math.PI * (beat % 1)) * (pose === 0 ? 12 : 5);
  const sway = reduced ? 0 : Math.sin(beat * Math.PI / 2) * 6;

  for (const { x, feet, size, dancer } of CHEER_FORMATION) {
    const center = x + sway;

    ctx.fillStyle = 'rgba(43, 77, 22, 0.27)';
    ctx.beginPath();
    ctx.ellipse(center, feet, size * 0.21 - lift * 0.45, size * 0.037, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.drawImage(sprites, pose * frameSize, dancer * frameSize, frameSize, frameSize,
      center - size / 2, feet - size - lift, size, size);
  }
}

function drawBunting(ctx: CanvasRenderingContext2D) {
  const left = 34;
  const right = WIDTH - left;
  const endY = 32;
  const sag = 24;
  function ropeY(x: number) {
    const t = (x - left) / (right - left);
    return endY + 4 * sag * t * (1 - t);
  }

  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#4d4845';
  for (let i = 0; i < 20; i++) {
    const x = 55 + 43 * i;
    ctx.fillStyle = FLAG_COLORS[i % FLAG_COLORS.length];
    ctx.beginPath();
    ctx.moveTo(x, ropeY(x));
    ctx.lineTo(x + 33, ropeY(x + 33));
    ctx.lineTo(x + 16.5, ropeY(x + 16.5) + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(left, endY);
  ctx.quadraticCurveTo(WIDTH / 2, endY + 2 * sag, right, endY);
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = '#f1d9a2';
  ctx.stroke();
  ctx.restore();
}

function fillStandPanel(ctx: CanvasRenderingContext2D, top: number, bottom: number, inset: number, base: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(inset, top);
  ctx.lineTo(WIDTH - inset, top);
  ctx.lineTo(WIDTH - base, bottom);
  ctx.lineTo(base, bottom);
  ctx.closePath();
  ctx.fill();
}

function drawClockTower(ctx: CanvasRenderingContext2D, clock: string) {
  ctx.fillStyle = '#9e7854';
  ctx.fillRect(430, 100, 100, 60);
  ctx.fillStyle = '#f8e6c4';
  ctx.fillRect(433, 102, 94, 58);
  ctx.fillStyle = '#c08b59';
  ctx.fillRect(425, 97, 110, 9);
  ctx.fillStyle = '#fff1d2';
  ctx.fillRect(429, 97, 102, 3);
  ctx.fillStyle = '#a6653b';
  ctx.fillRect(439, 114, 82, 30);
  ctx.fillStyle = '#232835';
  ctx.fillRect(442, 117, 76, 24);
  ctx.fillStyle = '#ffda88';
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clock, WIDTH / 2, 130, 69);
}

function drawGrandstand(ctx: CanvasRenderingContext2D, crowd: HTMLImageElement, seconds: number, reduced: boolean) {
  const spriteWidth = crowd.naturalWidth / SPECTATORS;
  const spriteHeight = crowd.naturalHeight / CHEER_FRAMES;
  const upperBody = 0.66;
  let person = 0;

  fillStandPanel(ctx, 153, 319, 271, 128, '#542d36');
  fillStandPanel(ctx, 153, 315, 271, 134, '#98503b');
  fillStandPanel(ctx, 160, 312, 284, 147, '#d37d4d');
  fillStandPanel(ctx, 164, 306, 290, 158, '#ffcb7b');
  fillStandPanel(ctx, 168, 307, 300, 176, '#694551');
  ctx.fillStyle = '#b85b40';
  ctx.fillRect(280, 153, 400, 21);
  ctx.fillStyle = '#ffc57b';
  ctx.fillRect(280, 153, 400, 3);
  for (let x = 294; x < 673; x += 19) {
    ctx.save();
    ctx.translate(x, 163);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }

  for (const { count, y, size, x, gap, left } of STAND_ROWS) {
    fillStandPanel(ctx, y - 13, y + 4, left + 12, left, '#503d4b');
    for (let seat = 0; seat < count; seat++, person++) {
      const center = x + seat * gap;
      if (!crowd.naturalWidth) continue;
      const speed = reduced ? 2 : 7 + (person % 4) * 0.65;
      const phase = seconds * speed + person * 2.2;
      const frame = Math.floor(phase) % CHEER_FRAMES;
      const bounce = reduced ? 0 : Math.sin(phase * 0.7) * 1.5;
      ctx.drawImage(crowd, person * spriteWidth, frame * spriteHeight, spriteWidth, spriteHeight * upperBody,
        center - size / 2, y - size * upperBody + bounce, size, size * upperBody);
    }
    fillStandPanel(ctx, y - 5, y + 10, left, left - 11, '#b85739');
    fillStandPanel(ctx, y - 5, y - 2, left, left - 2, '#f9b76d');
  }
  fillStandPanel(ctx, 295, 317, 166, 132, '#a04f3e');
  fillStandPanel(ctx, 295, 298, 166, 161, '#ffcb7b');
  fillStandPanel(ctx, 302, 312, 164, 150, '#793b40');
  fillStandPanel(ctx, 313, 317, 143, 132, '#e99c60');
  ctx.fillStyle = '#ffc57b';
  for (let x = 188; x < WIDTH - 180; x += 23) {
    ctx.beginPath();
    ctx.ellipse(x, 307, 5, 2.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

type TugPull = { id: number; side: 'blue' | 'red'; lead: number };
export type TugTeam = 'blue' | 'red';
export type TugMotion = {
  lead: number;
  pulls: readonly TugPull[];
  bananaHits?: Partial<Record<TugTeam, number>>;
};

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? radius : radius * 0.36;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBananaSlip(
  ctx: CanvasRenderingContext2D,
  sprites: HTMLImageElement,
  team: TugTeam,
  age: number,
  split: boolean,
) {
  // Reduced motion must still show the slip: the frames are the effect, so the sitting pose is never forced early.
  const frame = BANANA_FRAME_END_MS.findIndex((end) => age < end);
  const cellW = sprites.naturalWidth / 2;
  const cellH = sprites.naturalHeight / 2;
  const groundY = 504;
  const drawW = split ? 452 : 680;
  const drawH = drawW * cellH / cellW;
  const centerX = split ? WIDTH * (team === 'blue' ? 0.25 : 0.75) : WIDTH / 2;
  const captionY = groundY - drawH - 18;
  ctx.save();
  ctx.drawImage(sprites, frame % 2 * cellW, Math.floor(frame / 2) * cellH, cellW, cellH,
    centerX - drawW / 2, groundY - drawH, drawW, drawH);
  ctx.font = `800 ${split ? 26 : 32}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = team === 'blue' ? '#133a74' : '#791e26';
  ctx.fillStyle = '#ffed88';
  const message = team === 'blue' ? 'ทีมฟ้า −1 คะแนน' : 'ทีมแดง −1 คะแนน';
  ctx.strokeText(message, centerX, captionY);
  ctx.fillText(message, centerX, captionY);
  ctx.restore();
}

function drawFireworkBurst(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
  color: string, rotation: number, progress: number, reduced: boolean,
) {
  const trails = new Path2D();
  const sparks = new Path2D();
  const expand = (t: number) => 1 - (1 - t) ** 2;
  const gravity = reduced ? 28 : 43;
  const fade = 1 - progress ** 2;

  for (const [i, { angle, reach, trail }] of FIREWORK_SPARKS.entries()) {
    const direction = angle + rotation;
    const dx = Math.cos(direction) * radius * reach;
    const dy = Math.sin(direction) * radius * reach;
    const tail = Math.max(0, progress - trail);
    for (let step = 0; step <= 5; step++) {
      const t = tail + (progress - tail) * step / 5;
      const distance = expand(t);
      const px = x + dx * distance;
      const py = y + dy * distance + gravity * t ** 2;
      if (step === 0) trails.moveTo(px, py);
      else trails.lineTo(px, py);
    }

    if (progress > 0.2) {
      const t = Math.max(0, progress - 0.03 - (i % 6) * 0.036);
      const px = x + dx * expand(t);
      const py = y + dy * expand(t) + gravity * t ** 2 + (i % 5) * 1.7;
      const size = i % 3 === 0 ? 3.3 : 2;
      sparks.rect(px - size / 2, py - size / 2, size, size);
    }
  }

  const plume = ctx.createRadialGradient(x, y, 0, x, y, radius);
  plume.addColorStop(0, '#fffbea');
  plume.addColorStop(0.18, '#fff1c0');
  plume.addColorStop(0.55, color);
  plume.addColorStop(1, color);
  ctx.globalAlpha = fade * 0.8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.4;
  ctx.stroke(trails);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = fade;
  ctx.strokeStyle = plume;
  ctx.lineWidth = 1.7;
  ctx.stroke(trails);
  ctx.fillStyle = '#fff5d6';
  ctx.fill(sparks);

  const coreSize = 5 + 13 * (1 - progress);
  drawSparkle(ctx, x, y, coreSize, '#fff9dc', 0.9 * fade);
}

function drawFireworks(ctx: CanvasRenderingContext2D, seconds: number, accent: string, reduced: boolean) {
  const launchDuration = 0.48;
  const burstDuration = 1.65;
  const showTime = (seconds / (reduced ? 1.6 : 1)) % 5;

  const twilight = ctx.createLinearGradient(0, 0, 0, 274);
  twilight.addColorStop(0, 'rgba(9, 17, 45, 0.64)');
  twilight.addColorStop(0.52, 'rgba(12, 24, 55, 0.43)');
  twilight.addColorStop(1, 'transparent');
  ctx.fillStyle = twilight;
  ctx.fillRect(0, 0, WIDTH, 274);

  for (const { x, y, start, radius, gold } of FIREWORKS) {
    const age = showTime - start;
    if (age < 0 || age >= launchDuration + burstDuration) continue;
    const color = gold ? '#ffd86a' : accent;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.strokeStyle = color;

    if (age < launchDuration) {
      const trailY = y + (227 - y) * (1 - age / launchDuration);
      ctx.beginPath();
      ctx.moveTo(x, trailY);
      ctx.lineTo(x, trailY + 22);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#29324d';
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.stroke();
      drawSparkle(ctx, x, trailY, 7, '#fff7d4', 1);
      ctx.restore();
      continue;
    }

    const progress = (age - launchDuration) / burstDuration;
    drawFireworkBurst(ctx, x, y, radius * 1.22, color, start, progress, reduced);
    ctx.restore();
  }
}

function drawVictoryTeam(
  ctx: CanvasRenderingContext2D,
  poses: { crouch: HTMLImageElement; jump: HTMLImageElement; land: HTMLImageElement },
  winner: TugTeam,
  seconds: number,
  reduced: boolean,
) {
  // Each row follows its team's left-to-right lineup from the match atlas.
  const teamRow = winner === 'blue' ? 0 : 1;
  const drawW = 172;
  const groundY = 496;
  const startX = 246;
  const gapX = 156;
  const accent = winner === 'blue' ? '#77c7ff' : '#ff777e';
  drawFireworks(ctx, seconds, accent, reduced);
  if (!poses.jump.naturalWidth) return;

  // Sunny celebratory spotlight on the grass behind the winning team
  const glow = ctx.createRadialGradient(WIDTH / 2, 430, 30, WIDTH / 2, 440, 330);
  glow.addColorStop(0, winner === 'blue' ? 'rgba(191, 219, 254, 0.38)' : 'rgba(254, 205, 211, 0.38)');
  glow.addColorStop(0.55, 'rgba(254, 240, 138, 0.18)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(110, 250, WIDTH - 220, 280);

  for (let i = 0; i < VICTORY_WINNERS; i++) {
    const centerX = startX + i * gapX;
    const cycle = (seconds / (reduced ? 2.3 : 1.05) + i * 0.16) % 1;
    const airborne = cycle >= 0.22 && cycle < 0.73;
    const pose = airborne ? poses.jump : cycle < 0.22 ? poses.crouch : poses.land;
    const sprites = pose.naturalWidth ? pose : poses.jump;
    const cellW = sprites.naturalWidth / VICTORY_WINNERS;
    const cellH = sprites.naturalHeight / VICTORY_ROWS;
    const jumpRatio = airborne ? Math.sin(Math.PI * (cycle - 0.22) / 0.51) : 0;

    const jumpOffset = jumpRatio * (reduced ? 14 : 52);

    // Dynamic shadow on the grass that shrinks as the kid leaps higher
    ctx.save();
    ctx.fillStyle = `rgba(34, 72, 24, ${(0.3 * (1 - 0.48 * jumpRatio)).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      groundY,
      44 * (1 - 0.34 * jumpRatio),
      10.5 * (1 - 0.3 * jumpRatio),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();

    const h = (drawW * cellH) / cellW;
    // The four players in each atlas row share the same foot baseline.
    const footAnchor = h * 0.95;
    const drawX = centerX - drawW / 2;
    const drawY = groundY - footAnchor - jumpOffset;

    ctx.drawImage(
      sprites,
      i * cellW,
      teamRow * cellH,
      cellW,
      cellH,
      drawX,
      drawY,
      drawW,
      h,
    );

    if (!reduced && jumpRatio > 0.45) {
      const burst = (jumpRatio - 0.45) / 0.55;
      drawSparkle(ctx, centerX - 54, drawY + 46 - burst * 8, 9 + burst * 4, '#fde047', burst * 0.95);
      drawSparkle(ctx, centerX + 54, drawY + 38 - burst * 10, 8 + burst * 3.5, accent, burst * 0.9);
    }
  }
}

export function TugArena({
  motion,
  clock,
  winner = null,
}: {
  motion?: TugMotion;
  clock: string;
  winner?: TugTeam | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const preview = !motion;
  const motionRef = useRef(motion);
  const clockRef = useRef(clock);
  const winnerRef = useRef(winner);
  useEffect(() => { motionRef.current = motion; }, [motion]);
  useEffect(() => { clockRef.current = clock; }, [clock]);
  useEffect(() => { winnerRef.current = winner; }, [winner]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const pixels = Math.min(2560, Math.max(WIDTH, Math.round(canvas.clientWidth * dpr)));
      canvas.width = pixels;
      canvas.height = Math.round(pixels * HEIGHT / WIDTH);
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
      ctx.imageSmoothingQuality = 'high';
    }
    resizeCanvas();
    const resize = new ResizeObserver(resizeCanvas);
    resize.observe(canvas);
    const field = getCachedImage(ARENA_FIELD);
    const fallbackField = getCachedImage(TUG_FIELD);
    const crowd = getCachedImage(`${ART}stadium-crowd.webp`);
    const cheerleaderSprites = preview ? getCachedImage(CHEERLEADER_SPRITES) : null;
    const matchSprites = preview ? null : getCachedImage(MATCH_SPRITES);
    const bananaSprites = {
      blue: getCachedImage(BANANA_SHEETS.blue),
      red: getCachedImage(BANANA_SHEETS.red),
    };
    const victoryPoses = preview ? null : {
      crouch: getCachedImage(VICTORY_CROUCH),
      jump: getCachedImage(VICTORY_SPRITES),
      land: getCachedImage(VICTORY_LAND),
    };
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    let raf = 0;
    let last = performance.now();
    let pullFrame = 0;
    let lastPullId = 0;
    let currentPull: TugPull | undefined;
    let ambientFrame = 0;
    let settledLead = motionRef.current?.lead ?? 0;
    let shift = -settledLead * 13;
    let victoryStart: number | null = null;
    let cheerStart: number | null = null;

    function render(time: number) {
      if (!ctx) return;
      raf = requestAnimationFrame(render);
      const reduced = motionPreference.matches;
      const seconds = time / 1000;
      const activeWinner = winnerRef.current;

      ctx.fillStyle = '#9bc856';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (field.naturalWidth) {
        ctx.drawImage(field, 0, 0, WIDTH, HEIGHT);
        drawBunting(ctx);
      } else if (fallbackField.naturalWidth) {
        ctx.drawImage(fallbackField, 0, 0, WIDTH, HEIGHT);
      }
      drawClockTower(ctx, clockRef.current);
      const crowdSeconds = preview && reduced ? 0 : seconds;
      drawGrandstand(ctx, crowd, activeWinner && !reduced ? crowdSeconds * 1.45 : crowdSeconds, reduced);

      if (cheerleaderSprites) {
        if (cheerleaderSprites.naturalWidth) {
          cheerStart ??= time;
          drawCheerleaders(ctx, cheerleaderSprites, (time - cheerStart) / 1000, reduced);
        }
        return;
      }
      const matchMotion = motionRef.current;
      if (!matchMotion || !matchSprites || !victoryPoses) return;
      const { lead, pulls, bananaHits } = matchMotion;
      // Use elapsed time so a dropped frame skips a pose instead of slowing the animation.
      const elapsed = Math.max(0, Math.min(time - last, MAX_FRAME_DELTA_MS));
      const pullFrameMs = reduced ? PULL_FRAME_MS * 1.35 : PULL_FRAME_MS;
      const ambientFrameMs = reduced ? AMBIENT_FRAME_MS * 1.35 : AMBIENT_FRAME_MS;
      const cycleLength = FRAME_COUNT * 2;
      if (pulls.length === 0) {
        lastPullId = 0;
        currentPull = undefined;
        settledLead = lead;
      } else if (currentPull) {
        pullFrame += elapsed / pullFrameMs;
        if (pullFrame >= FRAME_COUNT) {
          settledLead = currentPull.lead;
          ambientFrame = currentPull.side === 'blue' ? FRAME_COUNT : 0;
          currentPull = undefined;
        }
      }
      if (matchSprites.naturalWidth && !currentPull) {
        const nextPull = pulls.find(({ id }) => id > lastPullId);
        if (!nextPull) {
          ambientFrame = (ambientFrame + elapsed / ambientFrameMs) % cycleLength;
        } else {
          const phase = ambientFrame % FRAME_COUNT;
          const side = ambientFrame < FRAME_COUNT ? 'blue' : 'red';
          if (phase < 1 || (side === nextPull.side && phase < FRAME_COUNT / 2)) {
            currentPull = nextPull;
            lastPullId = nextPull.id;
            pullFrame = phase;
          } else {
            // Return to the shared stance sooner when a scored pull is waiting.
            const start = ambientFrame - phase;
            const step = elapsed / (pullFrameMs * 0.7);
            ambientFrame = Math.min(start + FRAME_COUNT, ambientFrame + step) % cycleLength;
          }
        }
      }
      const target = -(currentPull?.lead ?? settledLead) * 13;
      shift = reduced ? target : target + (shift - target) * Math.exp(-elapsed / 75);
      last = time;
      if (!activeWinner) victoryStart = null;

      if (activeWinner) {
        victoryStart ??= time;
        drawVictoryTeam(ctx, victoryPoses, activeWinner, (time - victoryStart) / 1000, reduced);
        return;
      }

      if (bananaHits) {
        const now = Date.now();
        const blueAge = now - (bananaHits.blue ?? -Infinity);
        const redAge = now - (bananaHits.red ?? -Infinity);
        const blueHit = blueAge < BANANA_EFFECT_MS && bananaSprites.blue.naturalWidth > 0;
        const redHit = redAge < BANANA_EFFECT_MS && bananaSprites.red.naturalWidth > 0;
        const split = blueHit && redHit;
        if (blueHit) drawBananaSlip(ctx, bananaSprites.blue, 'blue', blueAge, split);
        if (redHit) drawBananaSlip(ctx, bananaSprites.red, 'red', redAge, split);
        if (blueHit || redHit) return;
      }

      if (matchSprites.naturalWidth) {
        const frameWidth = matchSprites.naturalWidth / ATLAS_COLUMNS;
        const frameHeight = matchSprites.naturalHeight / ATLAS_ROWS;
        // The atlas stores blue's pull first and red's pull second. Both start in the same stance.
        const frame = currentPull
          ? Math.floor(pullFrame) + (currentPull.side === 'red' ? FRAME_COUNT : 0)
          : Math.floor(ambientFrame);
        ctx.drawImage(matchSprites,
          frame % ATLAS_COLUMNS * frameWidth, Math.floor(frame / ATLAS_COLUMNS) * frameHeight, frameWidth, frameHeight,
          shift + 48, MATCH_TOP, 864, 152);
      }
    }
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
    };
  }, [preview]);

  const arenaLabel = preview
    ? 'เชียร์ลีดเดอร์ 5 คนเต้นโบกปอมปอมบนสนามกีฬาหน้ากองเชียร์'
    : winner
      ? `สนามชักเย่อ ${winner === 'blue' ? 'ทีมฟ้า' : 'ทีมแดง'} 4 คนกระโดดดีใจฉลองชัยชนะหน้ากองเชียร์บนสแตนด์`
      : 'สนามชักเย่อ ทีมฟ้าและทีมแดงทีมละ 4 คน มีกองเชียร์ 20 คนบนสแตนด์สามแถว';

  return <canvas className="tug-field" ref={canvasRef} role="img"
    aria-label={arenaLabel}
  />;
}
