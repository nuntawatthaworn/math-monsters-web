import { ELEMENT_META, type ElementType } from '../../shared/config';
import type { MonsterStageSkill, SkillVfxKind } from '../../shared/skills';

const TAU = Math.PI * 2;
export const EVOLUTION_REVEAL_AT = 2;
export const EVOLUTION_DURATION = EVOLUTION_REVEAL_AT + 1.25;
export const SKILL_WINDUP = 0.2;
export const SKILL_IMPACT_DURATION = 0.38;

type Motif = 'drop' | 'blade' | 'fang' | 'horn' | 'feather' | 'ring' | 'wave' | 'leaf' |
  'petal' | 'rock' | 'steam' | 'hex' | 'note' | 'ribbon' | 'moon' | 'star' |
  'prism' | 'gear' | 'bolt' | 'venom' | 'eclipse' | 'flame' | 'snow';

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

export function drawSkillCharge(
  ctx: CanvasRenderingContext2D, x: number, y: number, power: number, palette: Palette
) {
  const radius = (25 - power * 13) * palette.scale;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = power * 0.6;
  glow(ctx, x, y, radius * 1.7, palette.secondary, palette.primary);
  ctx.fillStyle = 'transparent';
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.68, power * 1.7, 0, TAU);
  ctx.stroke();
  mark(ctx, palette.motif, x, y, radius * 0.48, 0);
  ctx.restore();
}

export function drawSkillTrail(
  ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, progress: number,
  palette: Palette, width: number, bend: number
) {
  const length = Math.min(width * 0.66, 80 * palette.scale) * Math.min(1, progress * 4);
  const spread = (7 + palette.tier * 2) * palette.scale;
  const tail = x - dir * length;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const ribbon = ctx.createLinearGradient(tail, y, x, y);
  ribbon.addColorStop(0, 'transparent');
  ribbon.addColorStop(0.55, palette.primary);
  ribbon.addColorStop(1, palette.secondary);
  ctx.globalAlpha = 0.67;
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.moveTo(tail, y + bend);
  ctx.bezierCurveTo(tail + (x - tail) * 0.36, y + bend - spread * 2, x, y - spread, x, y);
  ctx.bezierCurveTo(x, y + spread, tail + (x - tail) * 0.52, y + bend + spread, tail, y + bend);
  ctx.fill();
  ctx.globalAlpha = 0.26;
  glow(ctx, x, y, spread * 2.6, palette.secondary, palette.primary);
  ctx.fillStyle = palette.primary;
  ctx.strokeStyle = palette.accent;
  for (let i = 1; i <= palette.tier + 1; i++) {
    const f = i / (palette.tier + 2);
    const py = y + bend * f + Math.sin(progress * 16 + i * 2.4) * spread * f;
    ctx.globalAlpha = (1 - f) * 0.73;
    mark(ctx, palette.motif, x - dir * length * f, py, (1 - f * 0.65) * spread * 0.42, dir * (f - 0.5));
  }
  ctx.restore();
}

export function drawSkillImpact(
  ctx: CanvasRenderingContext2D, x: number, y: number, progress: number,
  palette: Palette, multiplier = 1
) {
  const p = 1 - (1 - progress) ** 2;
  const radius = (24 + p * (37 + palette.tier * 5)) * palette.scale * multiplier;
  const fade = (1 - progress) ** 1.5;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = fade * 0.57;
  glow(ctx, x, y, radius, palette.secondary, palette.primary);
  ctx.globalAlpha = fade * 0.78;
  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 1 + (1 - progress) * 2.4;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.71, radius * 0.5, -0.26, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = palette.accent;
  ctx.fillStyle = palette.primary;
  const count = 5 + palette.tier * 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + 0.18;
    const r = radius * (0.65 + (i % 3) * 0.13);
    mark(ctx, palette.motif, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.77,
      (3 + (i % 3) * 1.5 + palette.tier) * multiplier, a + progress * 1.4);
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
