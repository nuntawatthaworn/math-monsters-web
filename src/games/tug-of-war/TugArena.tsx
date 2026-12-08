import { useEffect, useRef } from 'react';
import { getCachedImage } from '../../engine/monsterEngine';

export const TUG_FIELD = '/assets/arena/school-tug-of-war-field.webp';
const ART = '/assets/arena/school-tug-of-war-';
const WIDTH = 960;
const HEIGHT = 540;
const MATCH_SPRITES = `${ART}match-whole.webp`;
const VICTORY_SPRITES = `${ART}victory.webp`;
const VICTORY_COLS = 8;
const VICTORY_ROWS = 4;
const VICTORY_WINNERS = 4;
const FRAME_COUNT = 96;
const FRAME_MS = 18;
const AMBIENT_FRAME_MS = 24;
const ATLAS_COLUMNS = 8;
const ATLAS_ROWS = Math.ceil(FRAME_COUNT * 2 / ATLAS_COLUMNS);
const CHEER_FRAMES = 6;
const STAND_ROWS = [
  { count: 6, y: 216, size: 65, x: 328, gap: 61, left: 270 },
  { count: 7, y: 252, size: 70, x: 279, gap: 67, left: 230 },
  { count: 7, y: 288, size: 75, x: 251, gap: 76, left: 191 },
];
const SPECTATORS = STAND_ROWS.reduce((sum, row) => sum + row.count, 0);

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
export type TugMotion = { lead: number; pulls: readonly TugPull[] };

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

function drawVictoryTeam(
  ctx: CanvasRenderingContext2D,
  sprites: HTMLImageElement,
  winner: TugTeam,
  seconds: number,
  reduced: boolean,
) {
  if (!sprites.naturalWidth) return;
  const cellW = sprites.naturalWidth / VICTORY_COLS;
  const cellH = sprites.naturalHeight / VICTORY_ROWS;
  const baseCol = winner === 'blue' ? 0 : VICTORY_WINNERS;
  const drawW = 172;
  const drawH = (drawW * cellH) / cellW;
  const groundY = 496;
  const startX = 246;
  const gapX = 156;
  const accent = winner === 'blue' ? '#60a5fa' : '#fb7185';

  // Sunny celebratory spotlight on the grass behind the winning team
  const glow = ctx.createRadialGradient(WIDTH / 2, 430, 30, WIDTH / 2, 440, 330);
  glow.addColorStop(0, winner === 'blue' ? 'rgba(191, 219, 254, 0.38)' : 'rgba(254, 205, 211, 0.38)');
  glow.addColorStop(0.55, 'rgba(254, 240, 138, 0.18)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(110, 250, WIDTH - 220, 280);

  for (let i = 0; i < VICTORY_WINNERS; i++) {
    const centerX = startX + i * gapX;
    const cycle = (seconds * 1.55 + i * 0.23) % 1;

    let frame = i % 2 === 0 ? 3 : 2;
    let jumpRatio = 0;
    let scaleX = 1;
    let scaleY = 1;

    if (!reduced) {
      if (cycle < 0.16) {
        // Crouch anticipation before jumping
        const t = cycle / 0.16;
        const squash = Math.sin(t * Math.PI);
        frame = 0;
        jumpRatio = 0;
        scaleX = 1 + 0.045 * squash;
        scaleY = 1 - 0.055 * squash;
      } else if (cycle < 0.84) {
        // Airborne jump arc
        const airT = (cycle - 0.16) / 0.68;
        jumpRatio = Math.sin(airT * Math.PI);
        frame = airT < 0.36 ? 1 : airT < 0.78 ? 2 : 3;
        scaleX = 1 - 0.025 * jumpRatio;
        scaleY = 1 + 0.03 * jumpRatio;
      } else {
        // Happy landing bounce
        const landT = (cycle - 0.84) / 0.16;
        const squash = Math.sin(landT * Math.PI);
        frame = 3;
        jumpRatio = 0;
        scaleX = 1 + 0.03 * squash;
        scaleY = 1 - 0.035 * squash;
      }
    }

    const jumpOffset = jumpRatio * 38;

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

    const w = drawW * scaleX;
    const h = drawH * scaleY;
    // Foot baseline inside the 336px cell sits near 93% of cellH
    const footAnchor = h * 0.93;
    const drawX = centerX - w / 2;
    const drawY = groundY - footAnchor - jumpOffset;

    ctx.drawImage(
      sprites,
      (baseCol + i) * cellW,
      frame * cellH,
      cellW,
      cellH,
      drawX,
      drawY,
      w,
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
  motion: TugMotion;
  clock: string;
  winner?: TugTeam | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    const field = getCachedImage(TUG_FIELD);
    const crowd = getCachedImage(`${ART}stadium-crowd.webp`);
    const matchSprites = getCachedImage(MATCH_SPRITES);
    const victorySprites = getCachedImage(VICTORY_SPRITES);
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    let raf = 0;
    let last = performance.now();
    let pullFrame = 0;
    let lastPullId = 0;
    let currentPull: TugPull | undefined;
    let ambientFrame = 0;
    let settledLead = motionRef.current.lead;
    let shift = -settledLead * 13;

    function render(time: number) {
      if (!ctx) return;
      const { lead, pulls } = motionRef.current;
      const reduced = motionPreference.matches;
      const elapsed = Math.max(0, Math.min(time - last, FRAME_MS));
      const pullFrameMs = reduced ? FRAME_MS * 1.5 : FRAME_MS;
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
          ambientFrame = (ambientFrame + elapsed / (reduced ? AMBIENT_FRAME_MS * 2 : AMBIENT_FRAME_MS)) % cycleLength;
        } else {
          const phase = ambientFrame % FRAME_COUNT;
          const side = ambientFrame < FRAME_COUNT ? 'blue' : 'red';
          if (phase < 1 || (side === nextPull.side && phase < FRAME_COUNT / 2)) {
            currentPull = nextPull;
            lastPullId = nextPull.id;
            pullFrame = phase;
          } else {
            // Finish the movement in its current direction before changing sides.
            const start = ambientFrame - phase;
            const step = elapsed / pullFrameMs;
            ambientFrame = Math.min(start + FRAME_COUNT, ambientFrame + step) % cycleLength;
          }
        }
      }
      const target = -(currentPull?.lead ?? settledLead) * 13;
      shift = reduced ? target : target + (shift - target) * Math.exp(-elapsed / 95);
      last = time;
      const seconds = time / 1000;

      ctx.fillStyle = '#9bc856';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      if (field.naturalWidth) ctx.drawImage(field, 0, 0, WIDTH, HEIGHT);

      const activeWinner = winnerRef.current;
      drawClockTower(ctx, clockRef.current);
      drawGrandstand(ctx, crowd, activeWinner && !reduced ? seconds * 1.45 : seconds, reduced);

      if (activeWinner && victorySprites.naturalWidth) {
        drawVictoryTeam(ctx, victorySprites, activeWinner, seconds, reduced);
      } else if (matchSprites.naturalWidth) {
        const frameWidth = matchSprites.naturalWidth / ATLAS_COLUMNS;
        const frameHeight = matchSprites.naturalHeight / ATLAS_ROWS;
        // The atlas stores blue's pull first and red's pull second. Both start in the same stance.
        const frame = currentPull
          ? Math.floor(pullFrame) + (currentPull.side === 'red' ? FRAME_COUNT : 0)
          : Math.floor(ambientFrame);
        ctx.drawImage(matchSprites,
          frame % ATLAS_COLUMNS * frameWidth, Math.floor(frame / ATLAS_COLUMNS) * frameHeight, frameWidth, frameHeight,
          shift + 48, 310, 864, 152);
      }
      raf = requestAnimationFrame(render);
    }
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
    };
  }, []);

  const arenaLabel = winner
    ? `สนามชักเย่อ ${winner === 'blue' ? 'ทีมฟ้า' : 'ทีมแดง'} 4 คนกระโดดดีใจฉลองชัยชนะหน้ากองเชียร์บนสแตนด์`
    : 'สนามชักเย่อ ทีมฟ้าและทีมแดงทีมละ 4 คน มีกองเชียร์ 20 คนบนสแตนด์สามแถว';

  return <canvas className="tug-field" ref={canvasRef} role="img"
    aria-label={arenaLabel}
  />;
}
