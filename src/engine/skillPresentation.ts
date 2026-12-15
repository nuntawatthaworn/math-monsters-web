import { ELEMENT_META, type ElementType } from '../../shared/config';
import type { MonsterStageSkill, SkillVfxKind } from '../../shared/skills';
import {
  drawFourPointStar,
  drawSpeedSpikes,
  hexToRgba,
  radialBloom,
  strokeDoublePass,
} from './skills/primitives';

const TAU = Math.PI * 2;
export const EVOLUTION_REVEAL_AT = 2;
export const EVOLUTION_DURATION = EVOLUTION_REVEAL_AT + 1.25;
export const SKILL_WINDUP = 0.2;
export const SKILL_IMPACT_DURATION = 0.38;

type Motif = 'drop' | 'blade' | 'fang' | 'horn' | 'feather' | 'ring' | 'wave' | 'leaf' |
  'petal' | 'rock' | 'steam' | 'hex' | 'note' | 'ribbon' | 'moon' | 'star' |
  'prism' | 'gear' | 'bolt' | 'venom' | 'eclipse' | 'flame' | 'snow' | 'lava';

const SKILL_MOTIFS: Record<SkillVfxKind, Motif> = {
  jelly_orb: 'drop',
  claw_slash: 'blade',
  scythe_cross: 'moon',
  fang_bite: 'fang',
  horn_charge: 'horn',
  wing_feathers: 'feather',
  bubble_stream: 'ring',
  tidal_serpent: 'wave',
  pincer_snap: 'fang',
  fire_breath: 'flame',
  thorn_vines: 'leaf',
  petal_storm: 'petal',
  wafer_quake: 'rock',
  rock_quake: 'rock',
  magma_eruption: 'lava',
  steam_cannon: 'steam',
  tea_splash: 'wave',
  honey_hex: 'hex',
  musical_wind: 'note',
  mirage_ribbon: 'ribbon',
  lunar_crescent: 'moon',
  cosmic_orbit: 'star',
  prism_laser: 'prism',
  clockwork_sun: 'gear',
  cyber_blades: 'blade',
  thunder_bolt: 'bolt',
  venom_stinger: 'venom',
  soul_bell: 'ring',
  void_shards: 'eclipse',
};

const ELEMENT_MOTIFS: Record<ElementType, Motif> = {
  fire: 'flame', water: 'drop', nature: 'leaf', thunder: 'bolt', ice: 'snow',
  earth: 'rock', wind: 'feather', light: 'star', dark: 'eclipse',
};

export function skillPalette(element: ElementType, skill?: MonsterStageSkill) {
  const meta = ELEMENT_META[element];
  const tier = skill?.tier ?? 1;
  return {
    primary: skill?.primary ?? meta.primary,
    secondary: skill?.secondary ?? meta.secondary,
    accent: skill?.accent ?? '#fff8ed',
    tier,
    scale: skill?.scale ?? 1,
    motif: skill && skill.vfx !== 'jelly_orb' ? SKILL_MOTIFS[skill.vfx] : ELEMENT_MOTIFS[element],
  };
}

type Palette = ReturnType<typeof skillPalette>;

const EVOLUTION_COLORS = {
  1: ['#e6fdff', '#3edfff'],
  2: ['#e6fdff', '#3edfff'],
  3: ['#f3ddff', '#bf70ff'],
  4: ['#fff1b2', '#ffb029'],
} as const;

export function evolutionCoverAmount(elapsed: number) {
  // Keep the light fully closed across the frame that swaps the sprite.
  const closing = (elapsed - (EVOLUTION_REVEAL_AT - 0.42)) / 0.34;
  const opening = (EVOLUTION_REVEAL_AT + 0.36 - elapsed) / 0.36;
  const t = Math.max(0, Math.min(1, closing, opening));
  return t * t * (3 - 2 * t);
}

export const EVOLUTION_AURA_SRC = '/assets/vfx/evolution-aura-frames.webp';

const AURA_COLUMNS = 3;
const AURA_FRAME_SIZE = 512;
const AURA_ANCHORS = [
  [283, 478], [256, 478], [234, 480],
  [283, 471], [256, 467], [234, 467],
] as const;
const AURA_TINTS = { 1: -88, 2: -88, 3: 0, 4: 130 } as const;
const preparedAuraAtlases = new Map<number, HTMLCanvasElement>();

function prepareAuraAtlas(image: HTMLImageElement, hue: number) {
  const cached = preparedAuraAtlases.get(hue);
  if (cached) return cached;

  const atlas = document.createElement('canvas');
  atlas.width = image.naturalWidth;
  atlas.height = image.naturalHeight;
  const ctx = atlas.getContext('2d');
  if (!ctx) return image;

  if (hue) ctx.filter = `hue-rotate(${hue}deg) saturate(1.3)`;
  ctx.drawImage(image, 0, 0);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'destination-out';
  // Fade stray glow at the edges of each tile to keep the sheet seams out of the game.
  const feather = 26;
  for (let i = 0; i < AURA_ANCHORS.length; i++) {
    const left = (i % AURA_COLUMNS) * AURA_FRAME_SIZE;
    const top = Math.floor(i / AURA_COLUMNS) * AURA_FRAME_SIZE;
    const right = left + AURA_FRAME_SIZE;
    const bottom = top + AURA_FRAME_SIZE;
    const edges = [
      { x: left, y: top, w: feather, h: AURA_FRAME_SIZE, fromX: left, fromY: top, toX: left + feather, toY: top },
      { x: right - feather, y: top, w: feather, h: AURA_FRAME_SIZE, fromX: right, fromY: top, toX: right - feather, toY: top },
      { x: left, y: top, w: AURA_FRAME_SIZE, h: feather, fromX: left, fromY: top, toX: left, toY: top + feather },
      { x: left, y: bottom - feather, w: AURA_FRAME_SIZE, h: feather, fromX: left, fromY: bottom, toX: left, toY: bottom - feather },
    ];
    for (const { x, y, w, h, fromX, fromY, toX, toY } of edges) {
      const fade = ctx.createLinearGradient(fromX, fromY, toX, toY);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'transparent');
      ctx.fillStyle = fade;
      ctx.fillRect(x, y, w, h);
    }
  }
  preparedAuraAtlases.set(hue, atlas);
  return atlas;
}

function drawEvolutionAura(
  ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, x: number, footY: number,
  size: number, elapsed: number, charge: number, amount: number,
  tier: MonsterStageSkill['tier'], foreground: boolean
) {
  if (amount <= 0) return;
  const frame = Math.floor(elapsed * (9 + tier)) % AURA_ANCHORS.length;
  const height = Math.min(footY * 1.08, size * (1.16 + charge * 0.38));
  const width = Math.min(size * (1.45 + charge * 0.4), ctx.canvas.width / ctx.getTransform().a * 1.18);

  ctx.save();
  ctx.globalCompositeOperation = foreground ? 'source-over' : 'screen';
  ctx.globalAlpha = amount;
  if (atlas.complete && atlas.naturalWidth > 0) {
    const [anchorX, anchorY] = AURA_ANCHORS[frame];
    ctx.drawImage(
      prepareAuraAtlas(atlas, AURA_TINTS[tier]),
      (frame % AURA_COLUMNS) * AURA_FRAME_SIZE, Math.floor(frame / AURA_COLUMNS) * AURA_FRAME_SIZE,
      AURA_FRAME_SIZE, AURA_FRAME_SIZE, x - width * anchorX / AURA_FRAME_SIZE,
      footY - height * anchorY / AURA_FRAME_SIZE, width, height
    );
  } else {
    const [core, edge] = EVOLUTION_COLORS[tier];
    glow(ctx, x, footY - height * 0.42, size * 0.66, core, edge);
  }
  ctx.restore();
}

function drawEvolutionLightning(
  ctx: CanvasRenderingContext2D, x: number, y: number, size: number, elapsed: number,
  charge: number, release: number, energy: number, tier: MonsterStageSkill['tier'], foreground: boolean
) {
  const [core, edge] = EVOLUTION_COLORS[tier];
  const radius = Math.min(size * (0.64 + release * 0.35), ctx.canvas.width / ctx.getTransform().a * 0.43);
  const rotation = elapsed * (3.6 + tier * 0.24) + charge * charge * 4.5;
  const count = tier + 1;
  const segments = 10;
  const step = (1.1 + tier * 0.12) / segments;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let arc = 0; arc < count; arc++) {
    const tilt = arc % 2 === 0 ? -0.48 : 0.48;
    const start = rotation + arc * TAU / count;
    for (let i = 0; i <= segments; i++) {
      const angle = start + i * step;
      const jagged = Math.sin(i * 2.7 + arc * 4.3) * radius * 0.15;
      const px = Math.cos(angle) * (radius + jagged);
      const py = Math.sin(angle) * (size * 0.19 + jagged) + px * tilt;
      // Split the orbit at the sides so half of each arc passes behind the sprite.
      if (i > 0 && (Math.sin(angle - step / 2) >= 0) === foreground) {
        ctx.lineTo(px, py);
      } else {
        ctx.moveTo(px, py);
      }
    }
  }
  ctx.globalAlpha = energy * (foreground ? 0.58 : 0.4);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3.5 + tier * 0.55;
  ctx.stroke();
  ctx.globalAlpha = energy * (foreground ? 0.98 : 0.67);
  ctx.strokeStyle = core;
  ctx.lineWidth = 1.2 + charge * 0.8;
  ctx.stroke();
  ctx.restore();
}

function glow(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, core: string, edge: string
) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, core);
  light.addColorStop(0.43, edge);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function mark(
  ctx: CanvasRenderingContext2D, motif: Motif, x: number, y: number, size: number, angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.lineWidth = 0.17;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (motif) {
    case 'bolt':
      ctx.moveTo(0.47, -1);
      ctx.lineTo(-0.63, 0.09);
      ctx.lineTo(-0.02, 0.05);
      ctx.lineTo(-0.47, 1);
      ctx.lineTo(0.66, -0.17);
      ctx.lineTo(0.1, -0.13);
      break;
    case 'drop':
    case 'venom':
    case 'flame':
      ctx.moveTo(0, -1);
      ctx.bezierCurveTo(0.19, -0.49, 0.85, 0.12, 0.64, 0.65);
      ctx.bezierCurveTo(0.45, 1.11, -0.45, 1.11, -0.64, 0.65);
      ctx.quadraticCurveTo(-0.83, 0.06, 0, -1);
      if (motif !== 'drop') {
        ctx.moveTo(-0.18, 0.66);
        ctx.quadraticCurveTo(-0.24, 0.25, 0.29, 0.06);
      }
      break;
    case 'moon':
    case 'horn':
    case 'fang':
    case 'blade':
      ctx.moveTo(-0.88, 0.71);
      ctx.quadraticCurveTo(motif === 'blade' ? 1.12 : 0.5, 0.87, 0.84, -0.94);
      ctx.quadraticCurveTo(0.32, 0.17, -0.88, 0.71);
      break;
    case 'leaf':
    case 'feather':
    case 'petal':
      ctx.moveTo(-0.68, 0.75);
      ctx.quadraticCurveTo(-0.86, -0.77, 0.76, -0.87);
      ctx.quadraticCurveTo(0.93, 0.44, -0.68, 0.75);
      ctx.moveTo(-0.7, 0.77);
      ctx.lineTo(0.52, -0.58);
      break;
    case 'ring':
    case 'steam':
    case 'eclipse':
      ctx.ellipse(0, 0, 0.92, motif === 'eclipse' ? 0.52 : 0.85, 0, 0, TAU);
      if (motif === 'eclipse') {
        ctx.moveTo(0.43, 0);
        ctx.arc(0, 0, 0.43, 0, TAU);
      }
      break;
    case 'wave':
    case 'ribbon':
      ctx.moveTo(-0.99, 0.43);
      ctx.bezierCurveTo(-0.42, -1.25, 0.22, 1.14, 0.99, -0.47);
      ctx.moveTo(-0.55, 0.73);
      ctx.quadraticCurveTo(0.2, 0.16, 0.66, 0.45);
      break;
    case 'note':
      ctx.ellipse(-0.32, 0.54, 0.39, 0.25, -0.2, 0, TAU);
      ctx.moveTo(0.08, 0.49);
      ctx.lineTo(0.08, -0.83);
      ctx.quadraticCurveTo(0.79, -0.8, 0.69, -0.17);
      break;
    case 'snow':
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a), Math.sin(a));
      }
      break;
    default: {
      const corners = motif === 'prism' ? 4 : motif === 'rock' ? 5 : motif === 'hex' ? 6 :
        motif === 'star' ? 8 : 16;
      for (let i = 0; i < corners; i++) {
        const a = i * TAU / corners - Math.PI / 2;
        const r = i % 2 === 0 ? 1 : motif === 'star' ? 0.34 : motif === 'gear' ? 0.72 : 0.85;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      if (motif === 'prism' || motif === 'rock') {
        ctx.moveTo(0, -1);
        ctx.lineTo(0.16, 0.18);
        ctx.lineTo(-0.72, 0.19);
      }
    }
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function epicScale(palette: Palette): number {
  return (1.18 + (palette.tier - 1) * 0.14) * palette.scale;
}

export function drawSkillCharge(
  ctx: CanvasRenderingContext2D, x: number, y: number, power: number, palette: Palette
) {
  const p = Math.max(0, Math.min(1, power));
  const ep = epicScale(palette);
  const rx = (38 - p * 16) * ep;
  const ry = rx * 0.72;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Pass 1: Wide tinted ambient aura (no white center washout)
  const bloomR = (52 + palette.tier * 11) * ep * (0.72 + 0.38 * p);
  radialBloom(
    ctx,
    x,
    y,
    bloomR,
    hexToRgba(palette.secondary, 0.34 * p),
    hexToRgba(palette.primary, 0.28 * p)
  );

  // Pass 2: Sweeping inward spiral vortex arcs
  const streaks = 6 + palette.tier * 3;
  const rOut = (56 - p * 36) * ep;
  const rIn = (8 - p * 5) * ep;
  ctx.beginPath();
  for (let i = 0; i < streaks; i++) {
    const a0 = (i / streaks) * TAU + p * 2.4;
    const ac = a0 - 0.65;
    const a1 = a0 - 1.35;
    ctx.moveTo(x + Math.cos(a0) * rOut, y + Math.sin(a0) * rOut);
    ctx.quadraticCurveTo(
      x + Math.cos(ac) * (rOut * 0.5),
      y + Math.sin(ac) * (rOut * 0.5),
      x + Math.cos(a1) * rIn,
      y + Math.sin(a1) * rIn
    );
  }
  strokeDoublePass(ctx, palette.primary, 3.6 * ep, 0.55 * p, palette.accent, 1.3 * ep, 0.9 * p);

  // Pass 3: Rotating double magic rings + Tier 3+ runes + converging white pulse ring
  const outerRot = p * 1.65;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, outerRot, 0, TAU);
  strokeDoublePass(ctx, palette.primary, 3.4 * ep, 0.58 * p, palette.accent, 1.35 * ep, 0.88 * p);

  if (palette.tier >= 3) {
    // 8 radial tick-marks/runes around outer ring
    const cosR = Math.cos(outerRot);
    const sinR = Math.sin(outerRot);
    ctx.beginPath();
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * TAU;
      const lx0 = Math.cos(a) * rx * 0.92;
      const ly0 = Math.sin(a) * ry * 0.92;
      const lx1 = Math.cos(a) * rx * 1.12;
      const ly1 = Math.sin(a) * ry * 1.12;
      ctx.moveTo(x + lx0 * cosR - ly0 * sinR, y + lx0 * sinR + ly0 * cosR);
      ctx.lineTo(x + lx1 * cosR - ly1 * sinR, y + lx1 * sinR + ly1 * cosR);
    }
    strokeDoublePass(ctx, palette.secondary, 2.6 * ep, 0.55 * p, '#ffffff', 1.1 * ep, 0.85 * p);

    ctx.setLineDash([5 * ep, 7 * ep]);
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.66, ry * 0.66, -p * 2.15, 0, TAU);
    strokeDoublePass(ctx, palette.secondary, 2.4 * ep, 0.54 * p, '#ffffff', 1.0 * ep, 0.88 * p);
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.66, ry * 0.66, -p * 2.15, 0, TAU);
    strokeDoublePass(ctx, palette.secondary, 2.2 * ep, 0.5 * p, palette.accent, 1.0 * ep, 0.82 * p);
  }

  // Pulsing converging white shockwave ring
  const cp = (p * 1.6) % 1;
  const cR = (58 - cp * 46) * ep;
  ctx.globalAlpha = (1 - cp) * 0.75 * p;
  ctx.beginPath();
  ctx.ellipse(x, y, cR, cR * 0.72, -p * 0.9, 0, TAU);
  strokeDoublePass(ctx, palette.secondary, 2.4 * ep, 0.52, '#ffffff', 1.1 * ep, 0.92);

  // Pass 4: Rising vertical energy wisps + crossed lens-flare glint + inner mark
  const wisps = 3 + palette.tier * 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < wisps; i++) {
    const wp = (p * 1.8 + i / wisps) % 1;
    const frac = (i / Math.max(1, wisps - 1)) * 2 - 1;
    const wx = x + frac * rx * 0.85;
    const wy = y + rx * 0.45 - wp * rx * 1.4;
    ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.78 * p;
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : palette.accent;
    ctx.lineWidth = 1.5 * ep;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx, wy - (8 + palette.tier * 2) * ep);
    ctx.stroke();
  }

  const glintR = (10 + p * 10) * ep;
  ctx.globalAlpha = 0.9 * p;
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, x, y, glintR * 1.25, glintR * 0.48, p * 0.75);
  ctx.fill();
  drawFourPointStar(ctx, x, y, glintR * 0.48, glintR * 1.25, p * 0.75);
  ctx.fill();

  ctx.globalAlpha = 0.62 * p;
  ctx.fillStyle = palette.secondary;
  ctx.strokeStyle = palette.accent;
  mark(ctx, palette.motif, x, y, Math.max(5, rx * 0.36), 0);
  ctx.restore();
}

export function drawSkillTrail(
  ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, progress: number,
  palette: Palette, width: number, bend: number
) {
  const ep = epicScale(palette);
  const len = Math.min(width * 0.84, (105 + palette.tier * 22) * ep) * Math.min(1, progress * 4.5);
  const spread = (12 + palette.tier * 3.4) * ep;
  const tailX = x - dir * len;
  const tailY = y + bend;

  ctx.save();

  // Pass 1: Wide layered outer aura sheath ('screen' preserves saturated hue)
  ctx.globalCompositeOperation = 'screen';
  const outerGrad = ctx.createLinearGradient(tailX, tailY, x, y);
  outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
  outerGrad.addColorStop(0.3, hexToRgba(palette.primary, 0.52));
  outerGrad.addColorStop(0.72, hexToRgba(palette.secondary, 0.72));
  outerGrad.addColorStop(1, hexToRgba(palette.accent, 0.85));
  ctx.fillStyle = outerGrad;
  const sheath = spread * 1.55;
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.bezierCurveTo(
    tailX + (x - tailX) * 0.34,
    tailY - sheath * 1.4,
    x - dir * len * 0.12,
    y - sheath,
    x,
    y
  );
  ctx.bezierCurveTo(
    x - dir * len * 0.12,
    y + sheath,
    tailX + (x - tailX) * 0.48,
    tailY + sheath,
    tailX,
    tailY
  );
  ctx.closePath();
  ctx.fill();

  // Pass 2 ('lighter', tier >= 3): Silky curved twin twisting ribbon tendrils fading smoothly at tail
  ctx.globalCompositeOperation = 'lighter';
  if (palette.tier >= 3) {
    const amp = spread * 0.95;
    const segs = 20;
    const outerRibbonGrad = ctx.createLinearGradient(tailX, tailY, x, y);
    outerRibbonGrad.addColorStop(0, 'rgba(0,0,0,0)');
    outerRibbonGrad.addColorStop(0.35, hexToRgba(palette.primary, 0.55));
    outerRibbonGrad.addColorStop(0.85, hexToRgba(palette.accent, 0.85));
    outerRibbonGrad.addColorStop(1, '#ffffff');

    const innerRibbonGrad = ctx.createLinearGradient(tailX, tailY, x, y);
    innerRibbonGrad.addColorStop(0, 'rgba(0,0,0,0)');
    innerRibbonGrad.addColorStop(0.35, hexToRgba(palette.primary, 0.55));
    innerRibbonGrad.addColorStop(0.85, hexToRgba(palette.accent, 0.85));
    innerRibbonGrad.addColorStop(1, '#ffffff');

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sgn of [-1, 1]) {
      const pts: [number, number][] = [];
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const px = x - dir * len * f;
        const py =
          y +
          bend * f +
          sgn * Math.sin(f * Math.PI * 3 + progress * 18) * amp * Math.sin(f * Math.PI);
        pts.push([px, py]);
      }

      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let s = 1; s < pts.length - 1; s++) {
        const mx = (pts[s][0] + pts[s + 1][0]) * 0.5;
        const my = (pts[s][1] + pts[s + 1][1]) * 0.5;
        ctx.quadraticCurveTo(pts[s][0], pts[s][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);

      ctx.globalAlpha = 0.52;
      ctx.strokeStyle = outerRibbonGrad;
      ctx.lineWidth = 3.2 * ep;
      ctx.stroke();

      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = innerRibbonGrad;
      ctx.lineWidth = 1.25 * ep;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Pass 3: Tapered inner core filament + razor-thin white centerline speed-line
  const innerLen = len * 0.9;
  const innerTailX = x - dir * innerLen;
  const innerTailY = y + bend * 0.9;
  const coreSpread = spread * 0.28;
  const innerGrad = ctx.createLinearGradient(innerTailX, innerTailY, x, y);
  innerGrad.addColorStop(0, 'rgba(0,0,0,0)');
  innerGrad.addColorStop(0.4, hexToRgba(palette.secondary, 0.72));
  innerGrad.addColorStop(1, hexToRgba('#ffffff', 0.9));
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.moveTo(innerTailX, innerTailY);
  ctx.bezierCurveTo(
    innerTailX + (x - innerTailX) * 0.4,
    innerTailY - coreSpread,
    x - dir * innerLen * 0.1,
    y - coreSpread,
    x,
    y
  );
  ctx.bezierCurveTo(
    x - dir * innerLen * 0.1,
    y + coreSpread,
    innerTailX + (x - innerTailX) * 0.45,
    innerTailY + coreSpread,
    innerTailX,
    innerTailY
  );
  ctx.closePath();
  ctx.fill();

  const speedLen = len * 0.68;
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6 * ep;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - dir * speedLen, y + bend * 0.68);
  ctx.stroke();

  // Pass 4: Glowing spark/ember flecks + subtle mark accents at tier >= 2
  const sparkCount = 6 + palette.tier * 3;
  for (let i = 0; i < sparkCount; i++) {
    const f = (i + 1) / (sparkCount + 1);
    const sx = x - dir * len * f;
    const sy = y + bend * f + Math.sin(progress * 20 + i * 2.15) * spread * 0.92 * f;
    ctx.globalAlpha = (1 - f * 0.62) * 0.86;
    if (i % 2 === 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5 * ep;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - dir * (7 + palette.tier * 1.8) * ep, sy + Math.cos(i * 1.7) * 2.5 * ep);
      ctx.stroke();
    } else {
      ctx.fillStyle = i % 4 === 1 ? palette.accent : palette.secondary;
      ctx.beginPath();
      ctx.arc(sx, sy, (2.3 - f * 1.1) * ep, 0, TAU);
      ctx.fill();
    }
  }

  if (palette.tier >= 2) {
    const markFactors = palette.tier >= 3 ? [0.42, 0.72] : [0.48];
    ctx.fillStyle = palette.primary;
    ctx.strokeStyle = palette.accent;
    for (let i = 0; i < markFactors.length; i++) {
      const f = markFactors[i];
      const py = y + bend * f + Math.sin(progress * 16 + i * 2.4) * spread * f * 0.7;
      ctx.globalAlpha = (1 - f) * 0.45;
      mark(ctx, palette.motif, x - dir * len * f, py, (1 - f * 0.55) * spread * 0.34, dir * (f - 0.5));
    }
  }
  ctx.restore();
}

export function drawSkillImpact(
  ctx: CanvasRenderingContext2D, x: number, y: number, progress: number,
  palette: Palette, multiplier = 1
) {
  const pr = Math.max(0, Math.min(1, progress));
  const p = 1 - (1 - pr) ** 2.4;
  const fade = (1 - pr) ** 1.45;
  const sc = epicScale(palette) * multiplier;
  const baseR = (34 + p * (48 + palette.tier * 6)) * sc;

  ctx.save();

  // Pass 1: Tinted shock-bloom ('screen') + initial 4-ray screen-popping cross-flare ('lighter')
  ctx.globalCompositeOperation = 'screen';
  radialBloom(
    ctx,
    x,
    y,
    baseR * 1.35,
    hexToRgba(palette.secondary, fade * 0.55),
    hexToRgba(palette.primary, fade * 0.42)
  );

  ctx.globalCompositeOperation = 'lighter';
  if (pr < 0.38) {
    const flash = 1 - pr / 0.38;
    ctx.globalAlpha = flash * 0.94;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, x, y, baseR * 1.18, baseR * 0.22, 0);
    ctx.fill();
    drawFourPointStar(ctx, x, y, baseR * 0.22, baseR * 0.95, 0);
    ctx.fill();
    drawFourPointStar(ctx, x, y, baseR * 0.78, baseR * 0.16, Math.PI / 4);
    ctx.fill();
    drawFourPointStar(ctx, x, y, baseR * 0.78, baseR * 0.16, -Math.PI / 4);
    ctx.fill();
  }

  // Pass 2: Triple staggered perspective shockwave rings
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, baseR * 1.02, baseR * 0.6, -0.22, 0, TAU);
  strokeDoublePass(
    ctx,
    palette.primary,
    (5.6 - pr * 3.4) * sc,
    fade * 0.72,
    palette.accent,
    (2.1 - pr * 1.1) * sc,
    fade * 0.9
  );

  if (pr > 0.08) {
    const p2 = (pr - 0.08) / 0.92;
    const e2 = 1 - (1 - p2) ** 2;
    const r2 = (22 + e2 * (42 + palette.tier * 5)) * sc;
    const fade2 = (1 - p2) ** 1.4;
    ctx.beginPath();
    ctx.ellipse(x, y, r2 * 0.96, r2 * 0.58, 0.18, 0, TAU);
    strokeDoublePass(
      ctx,
      palette.secondary,
      (4.4 - p2 * 2.6) * sc,
      fade2 * 0.68,
      '#ffffff',
      (1.6 - p2 * 0.8) * sc,
      fade2 * 0.92
    );
  }

  if (pr < 0.65) {
    const p3 = pr / 0.65;
    const r3 = (10 + p3 * (32 + palette.tier * 4)) * sc;
    const fade3 = (1 - p3) ** 1.3;
    ctx.beginPath();
    ctx.ellipse(x, y, r3 * 0.92, r3 * 0.56, -0.08, 0, TAU);
    strokeDoublePass(
      ctx,
      palette.accent,
      (3.2 - p3 * 1.8) * sc,
      fade3 * 0.7,
      '#ffffff',
      (1.3 - p3 * 0.6) * sc,
      fade3 * 0.95
    );
  }

  // Pass 3: Piercing alternating long/short speed spikes (0.86 vertical scale for 440px arena headroom)
  const spikeCount = 10 + palette.tier * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.86);

  ctx.globalAlpha = fade * 0.76;
  ctx.fillStyle = palette.accent;
  drawSpeedSpikes(
    ctx,
    0,
    0,
    baseR * 0.3,
    baseR * 1.24,
    spikeCount,
    pr * 0.55,
    (5.2 + palette.tier) * sc
  );
  ctx.fill();

  ctx.globalAlpha = fade * 0.68;
  ctx.fillStyle = '#ffffff';
  drawSpeedSpikes(
    ctx,
    0,
    0,
    baseR * 0.34,
    baseR * 0.98,
    spikeCount,
    pr * 0.55,
    (2.3 + palette.tier * 0.4) * sc
  );
  ctx.fill();
  ctx.restore();

  // Pass 4: Outward radial spark streaks + glowing accent embers + spiraling motif marks
  const sparkCount = 8 + palette.tier * 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < sparkCount; i++) {
    const a = (i / sparkCount) * TAU + pr * 0.75;
    const r0 = baseR * (0.48 + (i % 3) * 0.12);
    const r1 = r0 + baseR * (0.28 + (i % 2) * 0.14);
    ctx.globalAlpha = fade * 0.86;
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : palette.secondary;
    ctx.lineWidth = (1.9 - (i % 2) * 0.4) * sc;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.78);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.78);
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(a + 0.12) * (r0 * 1.12),
      y + Math.sin(a + 0.12) * (r0 * 1.12) * 0.78,
      (2.1 + (i % 2) * 1.1) * sc,
      0,
      TAU
    );
    ctx.fill();
  }

  const markCount = 4 + palette.tier;
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.primary;
  for (let i = 0; i < markCount; i++) {
    const a = (i / markCount) * TAU + 0.18 + pr * 0.85;
    const r = baseR * (0.68 + (i % 3) * 0.13);
    ctx.globalAlpha = fade * 0.78;
    mark(
      ctx,
      palette.motif,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r * 0.75,
      (3.4 + (i % 3) * 1.4 + palette.tier) * multiplier,
      a + pr * 1.4
    );
  }
  ctx.restore();
}

export function drawEvolutionEnergy(
  ctx: CanvasRenderingContext2D, x: number, footY: number, size: number, elapsed: number,
  element: ElementType, nextSkill: MonsterStageSkill, foreground: boolean, atlas: HTMLImageElement
) {
  const palette = skillPalette(element, nextSkill);
  const charge = Math.min(1, elapsed / EVOLUTION_REVEAL_AT);
  const release = Math.max(0, (elapsed - EVOLUTION_REVEAL_AT) / (EVOLUTION_DURATION - EVOLUTION_REVEAL_AT));
  const energy = Math.min(1, charge * 3) * (1 - release) ** 1.5;
  const y = footY - size * 0.51;
  const [core, edge] = EVOLUTION_COLORS[nextSkill.tier];
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  if (!foreground) {
    ctx.globalAlpha = energy * 0.57;
    glow(ctx, x, footY - size * 0.12, size * 0.52, core, edge);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const ring = size * (0.45 + release * 0.32);
    ctx.ellipse(x, footY, ring, ring * 0.17, 0, 0, TAU);
    ctx.stroke();

    drawEvolutionAura(
      ctx, atlas, x, footY, size, elapsed, charge, energy * (0.28 + charge * 0.56), nextSkill.tier, false
    );
    drawEvolutionLightning(ctx, x, y, size, elapsed, charge, release, energy, nextSkill.tier, false);
  } else {
    drawEvolutionAura(
      ctx, atlas, x, footY, size, elapsed, charge, evolutionCoverAmount(elapsed), nextSkill.tier, true
    );
    drawEvolutionLightning(ctx, x, y, size, elapsed, charge, release, energy, nextSkill.tier, true);
    const count = 6 + nextSkill.tier * 3;
    ctx.strokeStyle = core;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const phase = (i / count + elapsed * (0.66 + (i % 4) * 0.12 + charge * 0.2)) % 1;
      const direction = i % 2 === 0 ? -1 : 1;
      const px = x + direction * size * (0.17 + (i % 5) * 0.09 + phase * 0.14);
      const py = footY - phase * size * 1.34;
      ctx.globalAlpha = energy * Math.sin(phase * Math.PI) * 0.78;
      ctx.lineWidth = 1 + (i % 3) * 0.45;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + direction * 2, py - size * (0.027 + phase * 0.04));
      ctx.stroke();
    }
    if (elapsed >= EVOLUTION_REVEAL_AT && release < 0.45) {
      ctx.globalAlpha = 1;
      drawSkillImpact(ctx, x, y, release / 0.45, palette, size / 190);
    }
  }
  ctx.restore();
}
