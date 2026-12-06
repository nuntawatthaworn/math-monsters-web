import { ELEMENT_META, type ElementType } from '../../shared/config';
import type { AnimProfile, MoveType } from '../../shared/monsters';
import type { AttackMotionStyle, MonsterStageSkill } from '../../shared/skills';
import spriteSheetsRaw from '../../shared/spriteSheets.json';
import {
  drawSkillCharge,
  drawSkillImpact,
  drawSkillTrail,
  EVOLUTION_DURATION,
  EVOLUTION_REVEAL_AT,
  SKILL_IMPACT_DURATION,
  SKILL_WINDUP,
  skillPalette,
} from './skillPresentation';

export type MonsterActionKind =
  | 'cheer'
  | 'hit'
  | 'charge'
  | 'attack'
  | 'evolve'
  | 'victory'
  | 'defeat';

export interface SpriteSheetDef {
  src: string;
  frames: number;
  fps: number;
  pingPong?: boolean;
}

export const SPRITE_SHEETS = spriteSheetsRaw as Record<string, SpriteSheetDef>;

export function getReadySpriteSheet(monsterId: string, form: number): SpriteSheetDef | null {
  const sheet = SPRITE_SHEETS[`${monsterId}_Stage${form + 1}`];
  if (!sheet) return null;

  const image = getCachedImage(sheet.src);
  return image.complete && image.naturalWidth > 0 && image.naturalWidth % sheet.frames === 0
    ? sheet
    : null;
}

export interface MonsterPose {
  sx: number;
  sy: number;
  dx: number;
  dy: number;
  rot: number; // degrees
  flashWhite: number; // 0..1
  flashRed: number; // 0..1
  alpha: number; // 0..1
  glowBoost: number; // 0..1
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind:
    | 'orb'
    | 'star'
    | 'spark'
    | 'ring'
    | 'leaf'
    | 'flake'
    | 'slash'
    | 'dust'
    | 'hex'
    | 'note'
    | 'petal';
  rot: number;
  vrot: number;
  gravity?: number;
}

export interface SkillEffect {
  element: ElementType;
  skill?: MonsterStageSkill;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  startedAt: number;
  duration: number;
  fireballRadius?: number;
}

const TAU = Math.PI * 2;
const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(src: string): HTMLImageElement {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img;
}

export const FORM_DISPLAY_SCALE = [0.48, 0.65, 0.82, 0.98];

/**
 * Clean, crisp pose calculator:
 * - Stage 1 (form === 0): cute bouncy jelly motion
 * - Stage 2-4 with real sprite sheet: rock-steady, crisp frame-by-frame animation (no artificial bouncing!)
 * - Stage 2-4 without sprite sheet yet: dignified subtle breathing only (zero distortion!)
 */
export function computeIdlePose(
  move: MoveType,
  t: number,
  a: number,
  form: number,
  hasSpriteSheet: boolean
): MonsterPose {
  const base: MonsterPose = {
    sx: 1,
    sy: 1,
    dx: 0,
    dy: 0,
    rot: 0,
    flashWhite: 0,
    flashRed: 0,
    alpha: 1,
    glowBoost: 0,
  };

  if (hasSpriteSheet) {
    base.dy = Math.sin(t * 2.2) * 0.008;
    return base;
  }

  if (form === 0) {
    const p = (t * TAU) / 1.35;
    const w = Math.sin(p) + 0.25 * Math.sin(p * 2 + 1);
    base.sx = 1 - 0.055 * a * w;
    base.sy = 1 + 0.075 * a * w;
    if (move === 'bounce') {
      const c = (t / 1.2) % 1;
      if (c < 0.55) {
        base.dy = -0.07 * a * Math.sin((Math.PI * c) / 0.55);
      }
    }
    return base;
  }

  const p = (t * TAU) / 2.8;
  base.sx = base.sy = 1 + 0.016 * Math.sin(p);
  if (move === 'hover' || move === 'flap') {
    base.dy = -0.045 + 0.035 * Math.sin(p);
  }
  return base;
}

export function applyActionOverlay(
  base: MonsterPose,
  action: { kind: MonsterActionKind; startedAt: number; motion?: AttackMotionStyle } | null,
  nowSec: number,
  form = 1
): { pose: MonsterPose; finished: boolean } {
  const pose: MonsterPose = { ...base };
  if (!action) return { pose, finished: false };
  const u = nowSec - action.startedAt;
  if (u < 0) return { pose, finished: false };

  switch (action.kind) {
    case 'cheer': {
      if (u >= 0.85) return { pose, finished: true };
      const hop = Math.abs(Math.sin((u * Math.PI) / 0.42));
      pose.dy -= 0.1 * hop;
      if (form === 0) {
        pose.sy *= 1 + 0.05 * hop;
      }
      pose.glowBoost = 0.7 * (1 - u / 0.85);
      return { pose, finished: false };
    }
    case 'hit': {
      if (u >= 0.5) return { pose, finished: true };
      const k = 1 - u / 0.5;
      pose.dx -= 0.06 * k * Math.sin(u * 50);
      pose.flashRed = 0.75 * k;
      pose.flashWhite = u < 0.08 ? 0.85 : 0;
      return { pose, finished: false };
    }
    case 'charge': {
      if (u >= 0.85) return { pose, finished: true };
      const p = u / 0.85;
      if (form === 0) {
        pose.sx *= 1 + 0.06 * p;
        pose.sy *= 1 - 0.06 * p;
      } else {
        const swell = 1 + 0.028 * p;
        pose.sx *= swell;
        pose.sy *= swell;
      }
      pose.glowBoost = 0.5 + 0.5 * p;
      return { pose, finished: false };
    }
    case 'attack': {
      if (u >= 0.85) return { pose, finished: true };
      const motion = action.motion ?? (form === 0 ? 'jelly' : 'lunge');

      if (motion === 'stomp') {
        // Heavy beasts, bulls, tortoises, titans: rear up high then slam down!
        if (u < 0.28) {
          const k = u / 0.28;
          pose.dy -= 0.13 * Math.sin((k * Math.PI) / 2);
          pose.dx -= 0.04 * k;
          pose.rot -= 5 * k;
          pose.glowBoost = k;
        } else if (u < 0.46) {
          const k = (u - 0.28) / 0.18;
          pose.dy += -0.13 * (1 - k) + 0.025 * k;
          pose.dx += -0.04 * (1 - k) + 0.18 * k;
          pose.rot += -5 * (1 - k) + 3 * k;
          pose.glowBoost = 1;
        } else {
          const k = (u - 0.46) / 0.39;
          pose.dy += 0.025 * (1 - k);
          pose.dx += 0.18 * (1 - k);
          pose.rot += 3 * (1 - k);
          pose.glowBoost = (1 - k) * 0.7;
        }
        return { pose, finished: false };
      }

      if (motion === 'swoop') {
        // Winged birds, bats, moths, mantas, gliders: lift into the air and swoop forward!
        if (u < 0.24) {
          const k = u / 0.24;
          pose.dy -= 0.15 * k;
          pose.dx -= 0.06 * k;
          pose.glowBoost = k;
        } else if (u < 0.54) {
          const k = (u - 0.24) / 0.3;
          const ease = 1 - Math.pow(1 - k, 3);
          pose.dy += -0.15 + 0.09 * ease;
          pose.dx += -0.06 + 0.3 * ease;
          pose.rot += 6 * Math.sin(k * Math.PI);
          pose.glowBoost = 1;
        } else {
          const k = (u - 0.54) / 0.31;
          pose.dy += -0.06 * (1 - k);
          pose.dx += 0.24 * (1 - k);
          pose.glowBoost = (1 - k) * 0.65;
        }
        return { pose, finished: false };
      }

      if (motion === 'slash') {
        // Claws, mantis scythes, pincers, stingers, reaper: crisp coil & lightning slash!
        if (u < 0.2) {
          const k = u / 0.2;
          pose.dx -= 0.11 * k;
          pose.rot -= 4 * k;
          pose.glowBoost = k;
        } else if (u < 0.44) {
          const k = (u - 0.2) / 0.24;
          const ease = 1 - Math.pow(1 - k, 4);
          pose.dx += -0.11 + 0.36 * ease;
          pose.rot += -4 + 9 * ease;
          pose.glowBoost = 1;
        } else {
          const k = (u - 0.44) / 0.41;
          pose.dx += 0.25 * (1 - k);
          pose.rot += 5 * (1 - k);
          pose.glowBoost = (1 - k) * 0.6;
        }
        return { pose, finished: false };
      }

      if (motion === 'cast') {
        // Cosmic, floating mechs, prisms, harp owls, tea masters, wraiths: levitate & channel!
        const arc = Math.sin((u / 0.85) * Math.PI);
        pose.dy -= 0.085 * arc;
        if (u < 0.3) {
          pose.glowBoost = u / 0.3;
        } else if (u < 0.55) {
          const k = (u - 0.3) / 0.25;
          pose.dx += 0.09 * Math.sin(k * Math.PI);
          pose.glowBoost = 1;
          pose.flashWhite = 0.22 * (1 - k);
        } else {
          pose.glowBoost = (1 - (u - 0.55) / 0.3) * 0.75;
        }
        return { pose, finished: false };
      }

      // Default 'lunge' / 'jelly'
      if (u < 0.22) {
        const k = u / 0.22;
        pose.dx -= 0.08 * k;
        if (form === 0) {
          pose.sx *= 1 + 0.08 * k;
          pose.sy *= 1 - 0.07 * k;
        }
        pose.glowBoost = k;
      } else if (u < 0.5) {
        const k = (u - 0.22) / 0.28;
        const ease = 1 - Math.pow(1 - k, 3);
        pose.dx += -0.08 + 0.28 * ease;
        if (form === 0) {
          pose.dy -= 0.06 * Math.sin(k * Math.PI);
        }
        pose.glowBoost = 1;
      } else {
        const k = (u - 0.5) / 0.35;
        pose.dx += 0.2 * (1 - k);
        pose.glowBoost = (1 - k) * 0.6;
      }
      return { pose, finished: false };
    }
    case 'evolve': {
      if (u >= EVOLUTION_DURATION) return { pose, finished: true };
      if (u < EVOLUTION_REVEAL_AT) {
        const lift = (u / EVOLUTION_REVEAL_AT) ** 2;
        pose.dy -= lift * 0.16;
        pose.flashWhite = lift * 0.85;
        pose.glowBoost = lift;
      } else {
        const landing = Math.max(0, 1 - (u - EVOLUTION_REVEAL_AT) / 0.6);
        pose.dy -= landing ** 2 * 0.13;
        pose.flashWhite = landing ** 4 * 0.63;
        pose.glowBoost = 1 - (u - EVOLUTION_REVEAL_AT) / (EVOLUTION_DURATION - EVOLUTION_REVEAL_AT);
      }
      return { pose, finished: false };
    }
    case 'victory': {
      const hop = Math.abs(Math.sin((u * Math.PI) / 0.55));
      pose.dy -= 0.08 * hop;
      pose.glowBoost = 0.55;
      return { pose, finished: false };
    }
    case 'defeat': {
      const p = Math.min(1, u / 0.9);
      pose.dx -= 0.45 * p;
      pose.dy -= 0.16 * Math.sin(p * Math.PI) - 0.14 * p * p;
      pose.rot -= 320 * p;
      pose.alpha = Math.max(0, 1 - p * 1.15);
      pose.flashRed = 0.6 * (1 - p);
      return { pose, finished: false };
    }
  }
}

function particleKindForSkill(
  element: ElementType,
  skill?: MonsterStageSkill
): Particle['kind'] {
  if (skill && skill.tier >= 2) {
    switch (skill.vfx) {
      case 'honey_hex':
        return 'hex';
      case 'musical_wind':
        return 'note';
      case 'petal_storm':
        return 'petal';
      case 'claw_slash':
      case 'scythe_cross':
      case 'lunar_crescent':
        return 'slash';
      case 'bubble_stream':
      case 'tea_splash':
      case 'soul_bell':
        return 'ring';
      case 'thunder_bolt':
      case 'cyber_blades':
        return 'spark';
      case 'cosmic_orbit':
      case 'prism_laser':
      case 'clockwork_sun':
        return 'star';
      case 'wafer_quake':
      case 'rock_quake':
        return 'dust';
      case 'thorn_vines':
        return 'leaf';
    }
  }

  const kindMap: Record<ElementType, Particle['kind']> = {
    fire: 'orb',
    water: 'ring',
    nature: 'leaf',
    thunder: 'spark',
    ice: 'flake',
    earth: 'dust',
    wind: 'slash',
    light: 'star',
    dark: 'orb',
  };
  return kindMap[element];
}

export function spawnElementalParticles(
  list: Particle[],
  element: ElementType,
  cx: number,
  cy: number,
  radius: number,
  count: number,
  burst = false,
  skill?: MonsterStageSkill
) {
  const meta = ELEMENT_META[element];
  const primary = skill?.primary ?? meta.primary;
  const secondary = skill?.secondary ?? meta.secondary;
  const accent = skill?.accent ?? secondary;
  const kind = particleKindForSkill(element, skill);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const dist = burst ? Math.random() * radius * 0.35 : radius * (0.4 + Math.random() * 0.7);
    const speed = burst ? 95 + Math.random() * 210 : 18 + Math.random() * 40;
    const vx = burst
      ? Math.cos(angle) * speed
      : element === 'wind'
      ? 45 + Math.random() * 55
      : (Math.random() - 0.5) * 30;
    const vy = burst
      ? Math.sin(angle) * speed - 35
      : element === 'earth'
      ? (Math.random() - 0.5) * 18
      : -(22 + Math.random() * 46);

    const roll = Math.random();
    const color = roll < 0.45 ? primary : roll < 0.82 ? secondary : accent;

    list.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist * 0.7,
      vx,
      vy,
      size: burst ? 5 + Math.random() * 8 : 3 + Math.random() * 5,
      life: 0,
      maxLife: burst ? 0.55 + Math.random() * 0.45 : 0.9 + Math.random() * 0.9,
      color,
      kind: burst && Math.random() > 0.68 ? 'star' : kind,
      rot: Math.random() * TAU,
      vrot: (Math.random() - 0.5) * 7,
      gravity: burst && (skill?.vfx === 'rock_quake' || skill?.vfx === 'wafer_quake') ? 280 : 0,
    });
  }
}

export function updateAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  dt: number
) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    if (p.gravity) p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;

    const alpha = 1 - p.life / p.maxLife;
    const scale = 0.5 + 0.5 * Math.sin((p.life / p.maxLife) * Math.PI);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = p.color;

    const r = p.size * scale;
    if (p.kind === 'ring') {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    } else if (p.kind === 'star') {
      drawStar(ctx, 0, 0, 5, r * 1.25, r * 0.5);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 1.5, -r * 0.5);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 1.5, r * 0.5);
      ctx.stroke();
    } else if (p.kind === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.35, r * 0.65, 0, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 1.1, r * 1.2, 0);
      ctx.quadraticCurveTo(0, r * 1.1, -r, 0);
      ctx.fill();
    } else if (p.kind === 'hex') {
      ctx.lineWidth = 1.8;
      drawPolygon(ctx, 0, 0, 6, r * 1.15);
      ctx.stroke();
    } else if (p.kind === 'note') {
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, r * 0.4, r * 0.65, r * 0.48, -0.35, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(r * 0.25, r * 0.35);
      ctx.lineTo(r * 0.25, -r * 1.2);
      ctx.lineTo(r * 0.95, -r * 0.8);
      ctx.stroke();
    } else if (p.kind === 'flake') {
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();
      }
    } else if (p.kind === 'slash') {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.6, -0.75, 0.75);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.beginPath();
      ctx.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawElementalSkill(
  ctx: CanvasRenderingContext2D,
  effect: SkillEffect,
  clock: number
): boolean {
  const nowSec = clock - effect.startedAt;
  const skill = effect.skill;
  const palette = skillPalette(effect.element, skill);
  const { primary, secondary, accent, tier, scale: sc } = palette;
  if (nowSec < 0) {
    if (nowSec >= -SKILL_WINDUP) {
      drawSkillCharge(ctx, effect.startX, effect.startY, 1 + nowSec / SKILL_WINDUP, palette);
    }
    return false;
  }
  const impactAge = nowSec - effect.duration;
  if (impactAge >= 0) {
    if (impactAge >= SKILL_IMPACT_DURATION) return true;
    drawSkillImpact(ctx, effect.targetX, effect.targetY, impactAge / SKILL_IMPACT_DURATION, palette);
    return false;
  }

  const t = nowSec / effect.duration;
  const u = skill?.motion === 'stomp' || skill?.motion === 'slash'
    ? t * t : 1 - (1 - t) ** 1.35;
  const arc = skill?.motion === 'swoop' ? -33 : skill?.motion === 'jelly' ? -12 : 0;
  const x = effect.startX + (effect.targetX - effect.startX) * u;
  const y = effect.startY + (effect.targetY - effect.startY) * u + Math.sin(t * Math.PI) * arc;
  const dir = effect.targetX >= effect.startX ? 1 : -1;
  const vfx = skill?.vfx ?? 'jelly_orb';

  drawSkillTrail(ctx, x, y, dir, u, palette, Math.abs(effect.targetX - effect.startX), -arc * 0.48);
  ctx.save();

  switch (vfx) {
    case 'jelly_orb': {
      // Stage 1: glossy wobbling jelly droplet + trailing mini droplets
      for (let k = 3; k >= 1; k--) {
        const tx = x - dir * k * 14 * sc;
        const ty = y + Math.sin(nowSec * 22 + k) * 4;
        ctx.fillStyle = k % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = 0.55 - k * 0.12;
        ctx.beginPath();
        ctx.arc(tx, ty, (13 - k * 2.5) * sc, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.translate(x, y - Math.sin(u * Math.PI) * 14);
      const wob = Math.sin(nowSec * 26) * 0.12;
      ctx.scale(dir * (1 + wob), 1 - wob);
      const r = 20 * sc;
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r * 1.15);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, secondary);
      g.addColorStop(0.85, primary);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.32, r * 0.28, r * 0.16, -0.5, 0, TAU);
      ctx.fill();
      break;
    }

    case 'claw_slash': {
      // Bear claws, cyber raptor claws, void predator claws
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;
      const count = tier >= 4 ? 4 : 3;
      const spacing = 12 * sc;
      for (let i = 0; i < count; i++) {
        const oy = (i - (count - 1) / 2) * spacing;
        const ox = (count / 2 - Math.abs(i - (count - 1) / 2)) * 7 * sc;
        ctx.fillStyle = i % 2 === 0 ? secondary : accent;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-22 * sc + ox, oy - 13 * sc);
        ctx.quadraticCurveTo(18 * sc + ox, oy - 2 * sc, 28 * sc + ox, oy + 5 * sc);
        ctx.quadraticCurveTo(10 * sc + ox, oy + 6 * sc, -20 * sc + ox, oy + 12 * sc);
        ctx.quadraticCurveTo(4 * sc + ox, oy, -22 * sc + ox, oy - 13 * sc);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'scythe_cross': {
      // Twin mantis blades (Bloodthorn, Jadeleaf, Petal) / crystal whip / twin reaper scythes (Skull)
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 18;
      const spin = Math.sin(nowSec * 16) * 0.22;
      for (const sgn of [-1, 1]) {
        ctx.save();
        ctx.rotate(sgn * (0.45 + spin));
        ctx.fillStyle = sgn > 0 ? secondary : accent;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 32 * sc, -1.05, 1.05);
        ctx.quadraticCurveTo(14 * sc, 0, 32 * sc * Math.cos(-1.05), 32 * sc * Math.sin(-1.05));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (tier >= 4) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22 * sc, 0, TAU);
        ctx.stroke();
      }
      break;
    }

    case 'fang_bite': {
      // Snapping jaws: Abyss anglerfish lure+jaws, Embercoil viper fangs, Fire lava wolf fangs
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;
      const bite = 0.2 + 0.8 * Math.abs(Math.cos(u * Math.PI * 2.5));
      const gap = 8 + bite * 16 * sc;

      // Energy core between jaws
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * sc);
      g.addColorStop(0, accent);
      g.addColorStop(0.5, primary);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * sc, 0, TAU);
      ctx.fill();

      // Upper & lower curved fangs
      for (const sgn of [-1, 1]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = primary;
        ctx.lineWidth = 2.2;
        for (const fx of [-8, 6, 18]) {
          const fh = (fx === 18 ? 15 : 10) * sc;
          ctx.beginPath();
          ctx.moveTo((fx - 5) * sc, sgn * gap);
          ctx.lineTo((fx + 5) * sc, sgn * gap);
          ctx.lineTo((fx + 2) * sc, sgn * (gap - fh));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Jaw arc
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 4 * sc;
        ctx.beginPath();
        ctx.moveTo(-18 * sc, sgn * (gap + 3));
        ctx.quadraticCurveTo(6 * sc, sgn * (gap + 8), 24 * sc, sgn * gap);
        ctx.stroke();
      }

      // Glowing angler lure antenna in front if cyan secondary (Abyss)
      if (secondary === '#22d3ee') {
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-6 * sc, -gap - 4);
        ctx.quadraticCurveTo(18 * sc, -gap - 20 * sc, 28 * sc, -4);
        ctx.stroke();
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(28 * sc, -4, 6.5 * sc, 0, TAU);
        ctx.fill();
      }
      break;
    }

    case 'horn_charge': {
      // Bull horns, stag beetle horn, boar tusks, cloud/frost goat horns + trailing shockwave
      for (let k = 3; k >= 1; k--) {
        const tx = x - dir * k * 16 * sc;
        ctx.strokeStyle = k % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = 0.65 - k * 0.15;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(tx, y, 8 * sc, (22 - k * 3) * sc, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;

      // Shockwave cone
      const cone = ctx.createLinearGradient(-26 * sc, 0, 32 * sc, 0);
      cone.addColorStop(0, 'rgba(0,0,0,0)');
      cone.addColorStop(0.6, primary);
      cone.addColorStop(1, secondary);
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(32 * sc, 0);
      ctx.lineTo(-22 * sc, -22 * sc);
      ctx.quadraticCurveTo(-8 * sc, 0, -22 * sc, 22 * sc);
      ctx.closePath();
      ctx.fill();

      // Twin swept horns / tusks piercing forward
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-10 * sc, sgn * 16 * sc);
        ctx.quadraticCurveTo(10 * sc, sgn * 20 * sc, 34 * sc, sgn * 3 * sc);
        ctx.quadraticCurveTo(12 * sc, sgn * 8 * sc, -6 * sc, sgn * 6 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'wing_feathers': {
      // Frost bird crystal feathers, Fire beast flame wings, Jadeleaf spirit, Starberry plumes, Plumveil moth, Tempest eagle
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 14;

      // Sweeping wing-gust arc
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 4.5 * sc;
      ctx.beginPath();
      ctx.arc(-6 * sc, 0, 28 * sc, -0.95, 0.95);
      ctx.stroke();

      const count = tier === 2 ? 3 : tier === 3 ? 5 : 7;
      for (let i = 0; i < count; i++) {
        const frac = (i - (count - 1) / 2) / Math.max(1, (count - 1) / 2);
        const fy = frac * 24 * sc + Math.sin(nowSec * 20 + i) * 2.5;
        const fx = (1 - Math.abs(frac) * 0.55) * 18 * sc - (i % 2) * 8;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(frac * 0.28);
        ctx.fillStyle = i % 2 === 0 ? secondary : primary;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16 * sc, 0);
        ctx.quadraticCurveTo(2 * sc, -5.5 * sc, -14 * sc, 0);
        ctx.quadraticCurveTo(2 * sc, 5.5 * sc, 16 * sc, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'bubble_stream': {
      // Bubble whale, Coraline seahorse pearls, Cobalt frost mist, Opaline snail pearls
      const count = tier === 2 ? 5 : tier === 3 ? 7 : 9;
      for (let i = 0; i < count; i++) {
        const lag = i / count;
        const bx = x - dir * lag * 56 * sc;
        const by = y + Math.sin(nowSec * 15 + i * 1.7) * (10 + i * 1.8) * sc;
        const br = (15 - i * 1.15) * sc;
        if (br <= 2) continue;
        const g = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, i % 2 === 0 ? secondary : accent);
        g.addColorStop(1, primary);
        ctx.globalAlpha = 0.9 - lag * 0.45;
        ctx.fillStyle = g;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'tidal_serpent': {
      ctx.translate(x, y);
      ctx.scale(dir * sc, sc);
      const turn = Math.sin(nowSec * 16) * 13;
      const tint = ctx.createLinearGradient(-92, 0, 24, 0);
      tint.addColorStop(0, 'transparent');
      tint.addColorStop(0.37, primary);
      tint.addColorStop(0.86, secondary);
      tint.addColorStop(1, accent);
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(-92, turn);
      ctx.bezierCurveTo(-52, turn + 26, -35, -38, 3, -25);
      ctx.bezierCurveTo(26, -20, 30, 3, 15, 13);
      ctx.quadraticCurveTo(22, -12, 2, -9);
      ctx.bezierCurveTo(-24, -8, -48, 30, -92, turn);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-78, -turn);
      ctx.bezierCurveTo(-52, -turn - 20, -23, 34, 19, 7);
      ctx.bezierCurveTo(-8, 39, -38, 6, -78, -turn);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, -8);
      ctx.bezierCurveTo(-17, -28, 10, -33, 22, -9);
      ctx.stroke();
      break;
    }

    case 'pincer_snap': {
      // Riptide shrimp/lobster pincers & Cobalt beetle mandibles
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = secondary;
      ctx.shadowBlur = 16;

      // Cavitation shockwave ring
      const pulse = 0.65 + 0.35 * Math.sin(nowSec * 30);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 4 * sc;
      ctx.beginPath();
      ctx.arc(8 * sc, 0, 22 * sc * pulse, 0, TAU);
      ctx.stroke();

      // Heavy upper & lower curved pincer claws snapping shut
      const openAngle = 0.08 + 0.42 * Math.abs(Math.cos(u * Math.PI * 3));
      for (const sgn of [-1, 1]) {
        ctx.save();
        ctx.rotate(sgn * openAngle);
        ctx.fillStyle = primary;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-20 * sc, sgn * 6 * sc);
        ctx.quadraticCurveTo(4 * sc, sgn * 28 * sc, 30 * sc, sgn * 3 * sc);
        ctx.lineTo(14 * sc, sgn * 8 * sc);
        ctx.lineTo(8 * sc, sgn * 3 * sc);
        ctx.lineTo(0, sgn * 9 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'fire_breath': {
      const radius = Math.min(effect.fireballRadius ?? 28 * sc, 37 * sc);
      ctx.translate(x, y);
      ctx.scale(dir * radius, radius);
      for (let i = 0; i < 3; i++) {
        const sweep = Math.sin(nowSec * 21 + i * 2.1) * 0.25;
        const tail = -3 + i * 0.5;
        const heat = ctx.createLinearGradient(tail, 0, 0.94, 0);
        heat.addColorStop(0, 'transparent');
        heat.addColorStop(0.38, primary);
        heat.addColorStop(0.74, i === 0 ? accent : secondary);
        heat.addColorStop(1, '#fff9ed');
        ctx.fillStyle = heat;
        ctx.beginPath();
        ctx.moveTo(tail, sweep + (i - 1) * 0.66);
        ctx.bezierCurveTo(-1.4, -1 + sweep, 0.91, -1.22 + i * 0.31, 0.94, 0);
        ctx.bezierCurveTo(0.87, 1.11 - i * 0.34, -0.94, 0.66, tail, sweep + (i - 1) * 0.66);
        ctx.fill();
      }
      break;
    }

    case 'thorn_vines': {
      // Bloodthorn crimson vines, Bramblejaw root eruption, Snowbell ice-bell vines
      ctx.shadowColor = primary;
      ctx.shadowBlur = 14;
      const strands = tier >= 4 ? 3 : 2;
      for (let v = 0; v < strands; v++) {
        const phase = v * 2.1;
        ctx.strokeStyle = v === 0 ? primary : secondary;
        ctx.lineWidth = (5 - v) * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const tailLen = 82 * sc;
        const points: [number, number][] = [];
        for (let s = 0; s <= 10; s++) {
          const f = s / 10;
          const vx = x - dir * (1 - f) * tailLen;
          const vy = y + Math.sin(nowSec * 20 + f * 6 + phase) * 14 * sc;
          points.push([vx, vy]);
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();
        ctx.fillStyle = v === 0 ? accent : secondary;
        for (let s = 1; s < points.length; s += 3) {
          const [vx, vy] = points[s];
          const side = s % 2 === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(vx - 3 * sc, vy);
          ctx.lineTo(vx + 3 * sc, vy);
          ctx.lineTo(vx + dir * 6 * sc, vy + side * 12 * sc);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'petal_storm': {
      // Peachbud blossoms, Petal royal flower mandala, Maple autumn leaves, Jadeleaf insect
      ctx.translate(x, y);
      ctx.rotate(nowSec * 11 * dir);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 14;
      const petals = tier >= 4 ? 8 : tier === 3 ? 6 : 5;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i / petals) * TAU);
        ctx.fillStyle = i % 2 === 0 ? primary : secondary;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(6 * sc, 0);
        ctx.quadraticCurveTo(18 * sc, -9 * sc, 28 * sc, 0);
        ctx.quadraticCurveTo(18 * sc, 9 * sc, 6 * sc, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Golden pollen / flower center
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 8 * sc, 0, TAU);
      ctx.fill();
      break;
    }

    case 'wafer_quake': {
      // Choco bear paw & crispy golden wafer armor slam!
      ctx.translate(x, y - Math.sin(u * Math.PI) * 18);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;

      if (tier >= 4) {
        // Rotating golden cross-hatched wafer shield + flying cocoa chunks
        ctx.save();
        ctx.rotate(nowSec * 8 * dir);
        const w = 24 * sc;
        ctx.fillStyle = secondary;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.roundRect(-w, -w, w * 2, w * 2, 6);
        ctx.fill();
        ctx.stroke();
        // Wafer grid lines
        ctx.strokeStyle = primary;
        ctx.lineWidth = 2;
        for (const off of [-w * 0.45, 0, w * 0.45]) {
          ctx.beginPath();
          ctx.moveTo(-w, off);
          ctx.lineTo(w, off);
          ctx.moveTo(off, -w);
          ctx.lineTo(off, w);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Cute chocolate bear paw print!
        ctx.scale(dir, 1);
        ctx.fillStyle = primary;
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(-2 * sc, 4 * sc, 13 * sc, 11 * sc, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        for (const [tx, ty] of [
          [-13, -11],
          [-4, -16],
          [6, -15],
          [13, -8],
        ]) {
          ctx.beginPath();
          ctx.arc(tx * sc, ty * sc, 5 * sc, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    }

    case 'rock_quake': {
      // Bastion mountain titan & Obsidian pangolin/armadillo/volcanic titan
      // Erupting jagged crystal/stone spikes along ground + rolling molten core
      for (let k = 0; k < 3; k++) {
        const sx = x - dir * k * 18 * sc;
        const sy = y + 14 * sc;
        const sh = (28 - k * 5) * sc;
        ctx.fillStyle = k === 0 ? primary : accent;
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx - 9 * sc, sy);
        ctx.lineTo(sx + dir * 4 * sc, sy - sh);
        ctx.lineTo(sx + 9 * sc, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.translate(x, y - Math.sin(u * Math.PI) * 24);
      ctx.rotate(nowSec * 10 * dir);
      ctx.fillStyle = primary;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 3;
      drawJaggedRock(ctx, 22 * sc);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'steam_cannon': {
      // Iron steam/furnace/factory tortoise: pressurized white steam rings + spinning brass cog + embers
      for (let k = 3; k >= 1; k--) {
        const sx = x - dir * k * 17 * sc;
        ctx.strokeStyle = secondary;
        ctx.globalAlpha = 0.7 - k * 0.16;
        ctx.lineWidth = 4 * sc;
        ctx.beginPath();
        ctx.ellipse(sx, y, 8 * sc, (14 + k * 4) * sc, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.translate(x, y);
      ctx.rotate(nowSec * 9 * dir);
      drawGear(ctx, 20 * sc, 8, primary, accent);
      break;
    }

    case 'tea_splash': {
      // Teacup otter: warm amber tea wave + floating green tea leaves + curling fragrant white steam
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      // Warm amber tea wave
      ctx.fillStyle = primary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6 * sc, 2 * sc, 24 * sc, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.quadraticCurveTo(10 * sc, 2 * sc, -6 * sc, -22 * sc);
      ctx.fill();
      ctx.stroke();

      // Fragrant curling steam ribbons rising up
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3 * sc;
      ctx.lineCap = 'round';
      for (const ox of [-10, 6]) {
        ctx.beginPath();
        ctx.moveTo(ox * sc, -6 * sc);
        ctx.quadraticCurveTo((ox + 7) * sc, -18 * sc, (ox - 3) * sc, -30 * sc);
        ctx.stroke();
      }

      // Floating green tea leaves
      ctx.fillStyle = secondary;
      for (const [lx, ly, rot] of [
        [14, -10, 0.4],
        [-14, 10, -0.5],
      ]) {
        ctx.save();
        ctx.translate(lx * sc, ly * sc);
        ctx.rotate(rot + nowSec * 6);
        ctx.beginPath();
        ctx.ellipse(0, 0, 8 * sc, 4 * sc, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'honey_hex': {
      // Honey grub/beetle/queen: glowing golden honeycomb hex cluster + honey droplets
      ctx.translate(x, y);
      ctx.rotate(Math.sin(nowSec * 8) * 0.15);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;
      const r = 13 * sc;
      const offsets: [number, number][] =
        tier === 2
          ? [[0, 0]]
          : tier === 3
          ? [
              [0, 0],
              [-r * 1.5, -r * 0.88],
              [-r * 1.5, r * 0.88],
            ]
          : [
              [0, 0],
              [r * 1.5, -r * 0.88],
              [r * 1.5, r * 0.88],
              [0, -r * 1.75],
              [0, r * 1.75],
              [-r * 1.5, -r * 0.88],
              [-r * 1.5, r * 0.88],
            ];
      for (const [hx, hy] of offsets) {
        ctx.fillStyle = primary;
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2.4;
        drawPolygon(ctx, hx, hy, 6, r * 0.92);
        ctx.globalAlpha = 0.78;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.stroke();
      }
      break;
    }

    case 'musical_wind': {
      // Lullaby owlet/harp-owl & Starberry songbird: harmonic wind strings + musical notes!
      ctx.shadowColor = primary;
      ctx.shadowBlur = 14;
      for (const lineOff of [-10, 0, 10]) {
        ctx.strokeStyle = lineOff === 0 ? secondary : primary;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let s = 0; s <= 8; s++) {
          const f = s / 8;
          const sx = x - dir * (1 - f) * 58 * sc;
          const sy = y + lineOff * sc + Math.sin(nowSec * 18 + f * 5) * 6 * sc;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      // Musical notes floating at head
      ctx.translate(x, y + Math.sin(nowSec * 16) * 5);
      for (const [nx, ny, col] of [
        [4 * dir, -6, accent],
        [-14 * dir, 8, secondary],
      ] as [number, number, string][]) {
        ctx.save();
        ctx.translate(nx * sc, ny * sc);
        ctx.fillStyle = col;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4 * sc;
        ctx.beginPath();
        ctx.ellipse(-4 * sc, 5 * sc, 6.5 * sc, 4.8 * sc, -0.35, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(1.5 * sc, 4 * sc);
        ctx.lineTo(1.5 * sc, -13 * sc);
        ctx.quadraticCurveTo(9 * sc, -10 * sc, 8 * sc, -4 * sc);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'mirage_ribbon': {
      // Mirage desert/ribbon fox, Mochi festival/moon bunny, Plumveil twilight veil
      ctx.shadowColor = primary;
      ctx.shadowBlur = 15;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        ctx.strokeStyle = rIdx === 0 ? secondary : rIdx === 1 ? primary : accent;
        ctx.lineWidth = (5.5 - rIdx * 1.2) * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const f = s / 10;
          const rx = x - dir * (1 - f) * 68 * sc;
          const ry = y + Math.sin(nowSec * 20 + f * 6.5 + rIdx * 1.6) * (13 - rIdx * 2) * sc;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }
      ctx.translate(x, y);
      if (tier >= 4) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 22 * sc, 0, TAU);
        ctx.stroke();
      }
      ctx.rotate(nowSec * 9);
      ctx.fillStyle = accent;
      drawStar(ctx, 0, 0, 5, 16 * sc, 7 * sc);
      ctx.fill();
      break;
    }

    case 'lunar_crescent': {
      // Moon hare: gleaming silver-gold crescent moon blade + lunar halo
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 18;
      if (tier >= 4) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-4 * sc, 0, 30 * sc, 0, TAU);
        ctx.stroke();
      }
      const R = 26 * sc;
      ctx.fillStyle = primary;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, R, -1.25, 1.25);
      ctx.quadraticCurveTo(R * 0.25, 0, R * Math.cos(-1.25), R * Math.sin(-1.25));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cosmic_orbit': {
      // Galaxy star fox / constellation stag / cosmic orbital guardian
      // Constellation tail
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const sx = x - dir * k * 16 * sc;
        const sy = y + (k % 2 === 0 ? -7 : 7) * sc;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.translate(x, y);
      ctx.shadowColor = secondary;
      ctx.shadowBlur = 18;

      // Tilted 3D orbital rings
      const ringCount = tier >= 4 ? 2 : 1;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        ctx.save();
        ctx.rotate(nowSec * 6 * (rIdx === 0 ? 1 : -1) + rIdx * 1.1);
        ctx.strokeStyle = rIdx === 0 ? primary : accent;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28 * sc, 10 * sc, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      ctx.rotate(nowSec * 8);
      ctx.fillStyle = primary;
      drawStar(ctx, 0, 0, 6, 18 * sc, 8 * sc);
      ctx.fill();
      break;
    }

    case 'prism_laser': {
      const colors = [primary, secondary, accent, '#fffcf6'];
      colors.forEach((col, idx) => {
        const oy = (idx - 1.5) * 7 * sc;
        ctx.strokeStyle = col;
        ctx.lineWidth = (idx === 3 ? 1.8 : 4.4) * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(effect.startX, effect.startY + oy * 0.4);
        ctx.quadraticCurveTo((effect.startX + x) / 2, y + oy * 2, x, y + oy * 0.35);
        ctx.stroke();
      });

      ctx.translate(x, y);
      ctx.rotate(Math.sin(nowSec * 8) * 0.36 * dir);
      ctx.scale(sc, sc);
      const facet = ctx.createLinearGradient(-16, -26, 18, 23);
      facet.addColorStop(0, '#fffff3');
      facet.addColorStop(0.34, secondary);
      facet.addColorStop(0.7, primary);
      facet.addColorStop(1, accent);
      ctx.fillStyle = facet;
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(19, -6);
      ctx.lineTo(12, 16);
      ctx.lineTo(-2, 24);
      ctx.lineTo(-17, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-17, 1);
      ctx.lineTo(2, -2);
      ctx.lineTo(19, -6);
      ctx.moveTo(0, -26);
      ctx.lineTo(2, -2);
      ctx.lineTo(-2, 24);
      ctx.stroke();
      break;
    }

    case 'clockwork_sun': {
      // Sundial cobra: spinning ornate golden gear + clock hands + solar halo
      ctx.translate(x, y);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 18;

      if (tier >= 3) {
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 32 * sc);
        grad.addColorStop(0, secondary);
        grad.addColorStop(0.6, primary);
        grad.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 32 * sc, 0, TAU);
        ctx.fill();
      }

      ctx.save();
      ctx.rotate(nowSec * 5 * dir);
      drawGear(ctx, 22 * sc, 10, primary, secondary);
      ctx.restore();

      // Clock hands
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(nowSec * 14) * 12 * sc, Math.sin(nowSec * 14) * 12 * sc);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(nowSec * 3) * 8 * sc, Math.sin(nowSec * 3) * 8 * sc);
      ctx.stroke();
      break;
    }

    case 'cyber_blades': {
      // Cyber robot hatchling laser & Stage 4 detached plasma-lightning blades!
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;

      // Digital HUD target ring
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-4 * sc, 0, 18 * sc, -1.1, 1.1);
      ctx.stroke();

      const blades =
        tier >= 4
          ? [
              [14, 0, 1.15],
              [-4, -15, 0.85],
              [-4, 15, 0.85],
            ]
          : [[6, 0, 1.0]];

      for (const [bx, by, bScale] of blades) {
        ctx.save();
        ctx.translate(bx * sc, by * sc);
        ctx.fillStyle = primary;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(22 * sc * bScale, 0);
        ctx.lineTo(-4 * sc * bScale, -6.5 * sc * bScale);
        ctx.lineTo(-14 * sc * bScale, 0);
        ctx.lineTo(-4 * sc * bScale, 6.5 * sc * bScale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'thunder_bolt': {
      // Tempest chick/thunderbird, Thunder bull/titan, Cloud storm ram
      const bolts = tier >= 4 ? [-10, 0, 10] : tier === 3 ? [-6, 6] : [0];
      ctx.shadowColor = primary;
      ctx.shadowBlur = 18;
      bolts.forEach((oy, bIdx) => {
        ctx.strokeStyle = bIdx % 2 === 0 ? primary : secondary;
        ctx.lineWidth = (bIdx === 1 || bolts.length === 1 ? 5.5 : 3.5) * sc;
        ctx.beginPath();
        ctx.moveTo(effect.startX, effect.startY + oy * 0.4);
        const segs = 7;
        for (let i = 1; i <= segs; i++) {
          const f = i / segs;
          const bx = effect.startX + (x - effect.startX) * f;
          const by =
            effect.startY +
            (y + oy - effect.startY) * f +
            (i < segs ? Math.sin(nowSec * 42 + i * 2.65 + bIdx * 2) * 13 * sc * Math.sin(f * Math.PI) : 0);
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.strokeStyle = '#fff9e5';
        ctx.lineWidth = 1.4 * sc;
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 10 * sc, 0, TAU);
      ctx.fill();
      break;
    }

    case 'venom_stinger': {
      // Venom scorpion: curved barbed stinger(s) (twin stingers at Stage 4!) + toxic acid cloud
      for (let k = 3; k >= 1; k--) {
        const vx = x - dir * k * 14 * sc;
        const vy = y + Math.sin(nowSec * 20 + k) * 6;
        ctx.fillStyle = k % 2 === 0 ? secondary : primary;
        ctx.globalAlpha = 0.65 - k * 0.14;
        ctx.beginPath();
        ctx.arc(vx, vy, (14 - k * 2) * sc, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = secondary;
      ctx.shadowBlur = 16;

      const stingers = tier >= 4 ? [-10, 10] : [0];
      for (const oy of stingers) {
        ctx.save();
        ctx.translate(0, oy * sc);
        ctx.fillStyle = primary;
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-18 * sc, -8 * sc);
        ctx.quadraticCurveTo(4 * sc, -18 * sc, 28 * sc, 0);
        ctx.lineTo(8 * sc, 5 * sc);
        ctx.lineTo(10 * sc, 11 * sc); // barb
        ctx.quadraticCurveTo(-4 * sc, 4 * sc, -18 * sc, -8 * sc);
        ctx.fill();
        ctx.stroke();
        // Glowing green venom drop at tip
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(28 * sc, 0, 4.2 * sc, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'soul_bell': {
      // Skull bell ghost/bone cage, Snowbell goat kid, Lantern baby bat, Plumveil spores
      // Concentric sonic chime waves + glowing bell/lantern core
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.shadowColor = primary;
      ctx.shadowBlur = 16;
      for (let rIdx = 1; rIdx <= 3; rIdx++) {
        ctx.strokeStyle = rIdx % 2 === 0 ? secondary : primary;
        ctx.lineWidth = (4 - rIdx * 0.8) * sc;
        ctx.beginPath();
        ctx.arc(4 * sc, 0, (12 + rIdx * 9) * sc, -0.85, 0.85);
        ctx.stroke();
      }
      // Bell / lantern silhouette rocking
      ctx.rotate(Math.sin(nowSec * 24) * 0.25);
      ctx.fillStyle = secondary;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-4 * sc, -2 * sc, 11 * sc, Math.PI, 0);
      ctx.lineTo(10 * sc, 10 * sc);
      ctx.lineTo(-18 * sc, 10 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-4 * sc, 12 * sc, 4 * sc, 0, TAU);
      ctx.fill();
      break;
    }

    case 'void_shards': {
      // Void glider / Stage 4 eclipse black-hole with orbiting sharp crystal shards
      ctx.translate(x, y);
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 28 * sc);
      g.addColorStop(0, '#05020d');
      g.addColorStop(0.55, primary);
      g.addColorStop(0.75, secondary);
      g.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 28 * sc, 0, TAU);
      ctx.fill();

      const shardCount = tier >= 4 ? 5 : 3;
      for (let i = 0; i < shardCount; i++) {
        const ang = nowSec * 9 + (i / shardCount) * TAU;
        const sx = Math.cos(ang) * 24 * sc;
        const sy = Math.sin(ang) * 14 * sc;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = i % 2 === 0 ? secondary : accent;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -9 * sc);
        ctx.lineTo(4.5 * sc, 0);
        ctx.lineTo(0, 9 * sc);
        ctx.lineTo(-4.5 * sc, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
  }

  ctx.restore();
  return false;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sides: number,
  r: number
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * TAU - Math.PI / 2;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawJaggedRock(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    const rad = i % 2 === 0 ? r : r * 0.74;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  r: number,
  teeth: number,
  fill: string,
  stroke: string
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const step = TAU / (teeth * 2);
  for (let i = 0; i < teeth * 2; i++) {
    const ang = i * step;
    const rad = i % 2 === 0 ? r : r * 0.78;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stroke;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, TAU);
  ctx.fill();
}

/**
 * Renders either a real multi-frame horizontal sprite sheet (if available for this monster+stage)
 * OR the crisp static PNG sprite — with ZERO mesh distortion!
 */
export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  profile: AnimProfile,
  element: ElementType,
  centerX: number,
  footY: number,
  boxSize: number,
  pose: MonsterPose,
  flipX: boolean,
  nowSec: number,
  showAura = true,
  sheet?: SpriteSheetDef | null
) {
  const meta = ELEMENT_META[element];

  // Dynamic ground shadow
  const lift = Math.max(0, -pose.dy);
  const shadowScale = Math.max(0.45, 1 - lift * 1.8) * pose.sx;
  ctx.save();
  ctx.globalAlpha = 0.34 * pose.alpha * Math.max(0.35, 1 - lift * 1.5);
  ctx.fillStyle = '#050816';
  ctx.beginPath();
  ctx.ellipse(
    centerX + pose.dx * boxSize,
    footY + 4,
    boxSize * 0.29 * shadowScale,
    boxSize * 0.068 * shadowScale,
    0,
    0,
    TAU
  );
  ctx.fill();
  ctx.restore();

  // Elemental floor aura glow
  if (showAura) {
    const auraR = boxSize * (0.35 + 0.03 * Math.sin(nowSec * 3.0) + pose.glowBoost * 0.15);
    const grad = ctx.createRadialGradient(
      centerX + pose.dx * boxSize,
      footY - boxSize * 0.24,
      auraR * 0.1,
      centerX + pose.dx * boxSize,
      footY - boxSize * 0.24,
      auraR * 1.35
    );
    grad.addColorStop(0, meta.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = (0.45 + pose.glowBoost * 0.5) * pose.alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(centerX + pose.dx * boxSize, footY - boxSize * 0.24, auraR * 1.35, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const activeImg = sheet ? getCachedImage(sheet.src) : img;

  if (!activeImg.complete || activeImg.naturalWidth === 0) return;

  let sx = 0;
  const sy = 0;
  let sw = activeImg.naturalWidth;
  const sh = activeImg.naturalHeight;

  if (sheet) {
    sw = activeImg.naturalWidth / sheet.frames;
    let frameIdx: number;
    if (sheet.pingPong && sheet.frames > 2) {
      const cycle = sheet.frames * 2 - 2;
      const step = Math.floor(nowSec * sheet.fps) % cycle;
      frameIdx = step < sheet.frames ? step : cycle - step;
    } else {
      frameIdx = Math.floor(nowSec * sheet.fps) % sheet.frames;
    }
    sx = frameIdx * sw;
  }

  const aspect = sw / sh;
  let drawH = boxSize;
  let drawW = boxSize * aspect;
  const maxW = Math.min((ctx.canvas.width / ctx.getTransform().a) * 0.94, boxSize * 1.55);
  if (drawW > maxW) {
    drawW = maxW;
    drawH = drawW / aspect;
  }

  const x = centerX + pose.dx * boxSize;
  const y = footY + pose.dy * boxSize;

  ctx.save();
  ctx.globalAlpha = pose.alpha;
  ctx.translate(x, y);
  if (flipX) ctx.scale(-1, 1);
  ctx.rotate((pose.rot * Math.PI) / 180);
  ctx.scale(pose.sx, pose.sy);

  if (pose.flashWhite > 0.05) {
    ctx.filter = `brightness(${1 + pose.flashWhite * 2.4})`;
  } else if (pose.flashRed > 0.05) {
    ctx.filter = `sepia(${pose.flashRed}) saturate(4) hue-rotate(-45deg) brightness(${1 + pose.flashRed * 0.3})`;
  } else if (pose.glowBoost > 0.1) {
    ctx.shadowColor = meta.primary;
    ctx.shadowBlur = 12 + pose.glowBoost * 22;
  }

  ctx.drawImage(activeImg, sx, sy, sw, sh, -drawW / 2, -drawH, drawW, drawH);
  ctx.restore();
  void profile;
}
