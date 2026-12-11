import type { ElementType } from '../../shared/config';
import type { SkillEffect } from './monsterEngine';

export const FINALE_ATLAS = '/assets/vfx/elemental-finales.webp';
export const FINALE_AFTER_IMPACT = 1.9;

const TILES: Record<ElementType, number> = {
  fire: 0, thunder: 1, water: 2, earth: 3, nature: 4, ice: 5, wind: 6, light: 7, dark: 8,
};

export function drawElementalFinale(
  ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, skill: SkillEffect,
  now: number, width: number, height: number,
) {
  const elapsed = now - skill.startedAt;
  const afterImpact = elapsed - skill.duration;
  if (elapsed <= 0 || afterImpact >= FINALE_AFTER_IMPACT || !atlas.complete || !atlas.naturalWidth) return;
  const tile = TILES[skill.element];
  const cellW = atlas.naturalWidth / 3;
  const cellH = atlas.naturalHeight / 3;
  const buildup = Math.min(1, elapsed / skill.duration);
  const fade = Math.min(1, (FINALE_AFTER_IMPACT - afterImpact) / 0.85);
  const burst = Math.max(0, afterImpact);
  const scale = Math.max(width / cellW, height / cellH) * (1 + 0.06 * buildup + 0.17 * (1 - Math.exp(-2.6 * burst)));
  const cropW = width / scale - 2;
  const cropH = height / scale - 2;
  ctx.save();
  ctx.globalAlpha = (0.78 * buildup ** 1.3 + 0.16 * Math.min(1, burst * 4)) * fade;
  if (skill.targetX < skill.startX) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(atlas, (tile % 3) * cellW + (cellW - cropW) / 2,
    Math.floor(tile / 3) * cellH + (cellH - cropH) / 2, cropW, cropH, 0, 0, width, height);
  ctx.restore();

  if (afterImpact < 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let wave = 0; wave < 3; wave++) {
    const progress = (afterImpact - wave * 0.17) / 1.35;
    if (progress < 0 || progress >= 1) continue;
    const radius = 12 + width * 0.54 * progress ** 0.8;
    ctx.globalAlpha = 0.72 * Math.min(1, progress * 12) * (1 - progress) ** 2;
    ctx.strokeStyle = wave % 2 === 0 ? (skill.skill?.primary ?? '#fff') : (skill.skill?.secondary ?? '#ffe7ab');
    ctx.lineWidth = 3 + 13 * (1 - progress);
    ctx.beginPath();
    ctx.ellipse(skill.targetX, skill.targetY, radius, radius * 0.67, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
