import type { SkillRenderer } from './types';
import {
  TAU,
  drawFourPointStar,
  drawJaggedPoints,
  drawSpeedSpikes,
  drawTaperedCrescent,
  hexToRgba,
  radialBloom,
  strokeDoublePass,
  tracePath,
} from './primitives';

/** 1. renderScytheCross (scythe_cross — Twin Mantis Blades & Reaper Scythes) */
export const renderScytheCross: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const r = (tier >= 4 ? 72 : tier === 3 ? 60 : 48) * sc;
  const spin = nowSec * (10 + tier * 2) * dir;

  ctx.save();
  ctx.translate(x, y);

  // Pass 1 ('screen'): Wide tinted outer bloom
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, r * 1.45, hexToRgba(secondary, 0.38), hexToRgba(primary, 0.24));

  // Pass 2 ('screen'): 2-3 sweeping circular whirl-smear motion arcs
  const arcCount = tier >= 4 ? 3 : 2;
  for (let a = 0; a < arcCount; a++) {
    const radius = (a === 0 ? r * 1.06 : r * 0.84);
    const span = TAU * 0.42;
    const startAngle = spin + (a * TAU) / arcCount;
    const endAngle = startAngle + span;

    const arcGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    arcGrad.addColorStop(0, hexToRgba(primary, 0.75));
    arcGrad.addColorStop(0.5, hexToRgba(secondary, 0.82));
    arcGrad.addColorStop(1, hexToRgba(accent, 0.9));

    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = (6 - a * 1.2) * sc;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.stroke();
  }

  // Pass 3 ('source-over'): 4 massive crossed protruding reaper scythe blades (X-vortex) with sharper hooked tips & offset
  ctx.globalCompositeOperation = 'source-over';
  const bladeCount = tier >= 4 ? 4 : 2;
  for (let b = 0; b < bladeCount; b++) {
    const bladeRot = spin + (b * Math.PI) / (bladeCount === 4 ? 2 : 1) + (bladeCount === 4 ? 0.35 * b : 0);
    ctx.save();
    ctx.rotate(bladeRot);
    ctx.translate(10 * sc, 0);

    const bladeGrad = ctx.createLinearGradient(0, -r, 0, r);
    bladeGrad.addColorStop(0, primary);
    bladeGrad.addColorStop(0.5, secondary);
    bladeGrad.addColorStop(1, accent);

    ctx.fillStyle = bladeGrad;
    drawTaperedCrescent(ctx, 0, 0, r, -0.85, 0.95, r * 0.36, 0.22);
    ctx.fill();

    // Saturated concave contrast edge & sharp trailing energy slash wisps
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.2 * sc;
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, -0.75, 0.85);
    ctx.stroke();

    ctx.restore();
  }

  // Pass 4 ('lighter'): Crisp #ffffff razor outer-arc stroke + Tier 4 spectral ring, diamond shards, cross-flare
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < bladeCount; b++) {
    const bladeRot = spin + (b * Math.PI) / (bladeCount === 4 ? 2 : 1) + (bladeCount === 4 ? 0.35 * b : 0);
    ctx.save();
    ctx.rotate(bladeRot);
    ctx.translate(10 * sc, 0);
    ctx.beginPath();
    ctx.arc(0, 0, r, -0.85, 0.95);
    strokeDoublePass(ctx, secondary, 3.5 * sc, 0.65, '#ffffff', 1.8 * sc, 0.95);
    ctx.restore();
  }

  if (tier >= 4) {
    // Orbiting spectral energy ring (dashed/segmented)
    ctx.save();
    ctx.rotate(-spin * 0.8);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.0 * sc;
    ctx.setLineDash([8 * sc, 6 * sc]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 6 flying diamond blade shards
    for (let s = 0; s < 6; s++) {
      const sa = spin * 1.5 + (s / 6) * TAU;
      const sr = r * (1.15 + (s % 2) * 0.22);
      const sx = Math.cos(sa) * sr;
      const sy = Math.sin(sa) * sr;
      ctx.fillStyle = s % 2 === 0 ? '#ffffff' : accent;
      drawFourPointStar(ctx, sx, sy, 7 * sc, 4 * sc, sa);
      ctx.fill();
    }
  }

  // Crisp central 4-point cross-flare
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 0, 0, 26 * sc, 26 * sc, spin * 0.5);
  ctx.fill();

  ctx.restore();
};

/** 2. renderFangBite (fang_bite — Ferocious Hinged Roaring Jaws) */
export const renderFangBite: SkillRenderer = ({ ctx, palette, x, y, dir, u, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const jawScale = sc * (tier >= 4 ? 1.55 : tier === 3 ? 1.38 : 1.22);
  const bite = Math.abs(Math.cos(u * Math.PI * 2.5));
  const jawAngle = 0.14 + bite * 0.42;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Swirling dark-to-bright maw energy vortex between jaws
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 24 * jawScale, 0, 48 * jawScale, hexToRgba(accent, 0.52), hexToRgba(primary, 0.32));
  for (let v = 0; v < 2; v++) {
    ctx.strokeStyle = hexToRgba(secondary, 0.65);
    ctx.lineWidth = (2.5 - v * 0.8) * jawScale;
    ctx.beginPath();
    ctx.arc(20 * jawScale, (v === 0 ? -1 : 1) * 14 * jawScale, 26 * jawScale, 0, TAU);
    ctx.stroke();
  }

  // Pass 2 ('source-over'): Hinged roaring jaws from back hinge at (-36*jawScale, 0)
  ctx.globalCompositeOperation = 'source-over';
  const drawHingedJaw = (isUpper: boolean) => {
    const sgn = isUpper ? -1 : 1;
    ctx.save();
    ctx.translate(-36 * jawScale, 0);
    ctx.rotate(sgn * jawAngle);

    const jawGrad = ctx.createLinearGradient(0, 0, 108 * jawScale, sgn * 24 * jawScale);
    jawGrad.addColorStop(0, primary);
    jawGrad.addColorStop(0.5, secondary);
    jawGrad.addColorStop(1, accent);

    ctx.fillStyle = jawGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(54 * jawScale, sgn * -28 * jawScale, 108 * jawScale, sgn * 2 * jawScale);
    ctx.quadraticCurveTo(54 * jawScale, sgn * 18 * jawScale, 0, sgn * 8 * jawScale);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.8 * jawScale;
    ctx.stroke();

    // 5 curved razor fangs pointing INWARD toward bite center (-sgn direction)
    const fangs = [
      { x: 96 * jawScale, h: 26 * jawScale },
      { x: 82 * jawScale, h: 22 * jawScale },
      { x: 68 * jawScale, h: 18 * jawScale },
      { x: 54 * jawScale, h: 15 * jawScale },
      { x: 42 * jawScale, h: 11 * jawScale },
    ];
    for (const f of fangs) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(f.x - 5 * jawScale, sgn * 4 * jawScale);
      ctx.lineTo(f.x + 2 * jawScale, sgn * (4 - f.h) * jawScale);
      ctx.lineTo(f.x + 7 * jawScale, sgn * 4 * jawScale);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.1 * jawScale;
      ctx.stroke();
    }
    ctx.restore();
  };

  drawHingedJaw(true);
  drawHingedJaw(false);

  // Tier 4: Second larger translucent spectral aura jaw + roaring mane wisps
  if (tier >= 4) {
    ctx.globalAlpha = 0.45;
    ctx.globalCompositeOperation = 'screen';
    ctx.save();
    ctx.scale(1.22, 1.22);
    drawHingedJaw(true);
    drawHingedJaw(false);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // Pass 3 (Special Angler Lure): When secondary === '#22d3ee', draw curved glowing bioluminescent antenna
  if (secondary === '#22d3ee') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3.2 * jawScale;
    ctx.beginPath();
    ctx.moveTo(-28 * jawScale, -24 * jawScale);
    ctx.bezierCurveTo(-4 * jawScale, -52 * jawScale, 28 * jawScale, -42 * jawScale, 46 * jawScale, -16 * jawScale);
    ctx.stroke();

    radialBloom(ctx, 46 * jawScale, -16 * jawScale, 22 * jawScale, hexToRgba('#ffffff', 0.9), hexToRgba('#22d3ee', 0.5));
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, 46 * jawScale, -16 * jawScale, 9 * jawScale, 9 * jawScale, 0);
    ctx.fill();
  }

  // Pass 4 ('lighter'): 4-8 tearing jagged bite-sparks + expanding elliptical bite shock-ring
  ctx.globalCompositeOperation = 'lighter';
  const sparkPts = drawJaggedPoints(12 * jawScale, 0, 64 * jawScale, 0, 6, 14 * jawScale, 73, nowSec * 20);
  tracePath(ctx, sparkPts);
  strokeDoublePass(ctx, accent, 3.0 * jawScale, 0.65, '#ffffff', 1.5 * jawScale, 0.95);

  if (tier >= 3) {
    ctx.save();
    ctx.translate(36 * jawScale, 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24 * jawScale * (1 + bite * 0.35), 42 * jawScale * (1 + bite * 0.35), 0, 0, TAU);
    strokeDoublePass(ctx, primary, 3.5 * jawScale, 0.6, '#ffffff', 1.6 * jawScale, 0.9);
    ctx.restore();
  }

  ctx.restore();
};

/** 3. renderHornCharge (horn_charge — Massive Piercing Ram-Horns + Mach Shockwave Cones) */
export const renderHornCharge: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const hs = sc * (tier >= 4 ? 1.55 : tier === 3 ? 1.38 : 1.22);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): 3/4/5 trailing tilted sonic pressure rings + organic scattered angular rock/elemental shards behind (-15..-75*hs)
  ctx.globalCompositeOperation = 'screen';
  const ringCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  for (let r = 0; r < ringCount; r++) {
    const rx = (-18 - r * 18) * hs;
    const rw = (18 + r * 6) * hs;
    const rh = (32 + r * 8) * hs;
    ctx.globalAlpha = (1 - r * 0.18) * 0.75;
    ctx.beginPath();
    ctx.ellipse(rx, 0, rw * 0.35, rh, 0, 0, TAU);
    strokeDoublePass(ctx, secondary, 3.2 * hs, 0.5, primary, 1.4 * hs, 0.8);
  }

  const shardCount = tier >= 4 ? 12 : tier === 3 ? 8 : 5;
  for (let d = 0; d < shardCount; d++) {
    const dx = (-15 - (d * 6)) * hs;
    const dy = (d % 2 === 0 ? 1 : -1) * (14 + (d * 8)) * hs;
    ctx.fillStyle = d % 3 === 0 ? accent : secondary;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(dx, dy, (3 + (d % 3)) * hs, 0, TAU);
    ctx.fill();
  }

  // Pass 2 ('screen'): 2 (or 3 at Tier 4) nested translucent Mach shockwave cones pointing FORWARD (right, +x)
  const coneCount = tier >= 4 ? 3 : 2;
  for (let c = 0; c < coneCount; c++) {
    const cScale = 1 - c * 0.15;
    const coneGrad = ctx.createLinearGradient(-54 * hs, 0, 62 * hs * cScale, 0);
    coneGrad.addColorStop(0, 'rgba(0,0,0,0)');
    coneGrad.addColorStop(0.55, hexToRgba(primary, 0.55));
    coneGrad.addColorStop(1, hexToRgba(secondary, 0.92));

    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(62 * hs * cScale, 0);
    ctx.lineTo(-54 * hs, -(42 + c * 12) * hs * cScale);
    ctx.lineTo(-24 * hs, 0);
    ctx.lineTo(-54 * hs, (42 + c * 12) * hs * cScale);
    ctx.closePath();
    ctx.fill();
  }

  // Pass 3 ('source-over'): Colossal twin swept-forward curved bull horns bowing outward then curving inward-forward
  ctx.globalCompositeOperation = 'source-over';
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(0, sgn * 10 * hs);
    ctx.rotate(sgn * 0.12);

    const hornGrad = ctx.createLinearGradient(-30 * hs, 0, 58 * hs, 0);
    hornGrad.addColorStop(0, '#fffdf7');
    hornGrad.addColorStop(0.5, secondary);
    hornGrad.addColorStop(1, primary);

    ctx.fillStyle = hornGrad;
    ctx.beginPath();
    ctx.moveTo(-30 * hs, sgn * 12 * hs);
    ctx.bezierCurveTo(-6 * hs, sgn * 36 * hs, 28 * hs, sgn * 24 * hs, 58 * hs, sgn * 4 * hs);
    ctx.bezierCurveTo(34 * hs, sgn * -2 * hs, 2 * hs, sgn * 2 * hs, -30 * hs, sgn * -12 * hs);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8 * hs;
    ctx.stroke();

    // Glowing energy horn-rings/ridges directly ON the horn body
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2 * hs;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const hx = (-14 + rIdx * 18) * hs;
      ctx.beginPath();
      ctx.moveTo(hx, sgn * (10 + rIdx * 3) * hs);
      ctx.lineTo(hx + 6 * hs, sgn * (2 + rIdx * 2) * hs);
      ctx.stroke();
    }

    if (tier >= 4) {
      ctx.fillStyle = accent;
      for (let s = 0; s < 3; s++) {
        const sx = (-8 + s * 16) * hs;
        const sy = sgn * (22 + s * 3) * hs;
        ctx.beginPath();
        ctx.moveTo(sx - 4 * hs, sy);
        ctx.lineTo(sx + 2 * hs, sy + sgn * 10 * hs);
        ctx.lineTo(sx + 6 * hs, sy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Pass 4 ('lighter'): Crisp #ffffff glowing spine highlights + forward piercing tip glint
  ctx.globalCompositeOperation = 'lighter';
  for (const sgn of [-1, 1]) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0 * hs;
    ctx.beginPath();
    ctx.moveTo(-24 * hs, sgn * 8 * hs);
    ctx.bezierCurveTo(-2 * hs, sgn * 28 * hs, 32 * hs, sgn * 18 * hs, 58 * hs, sgn * 4 * hs);
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 58 * hs, 4 * hs, 14 * hs, 14 * hs, 0);
  ctx.fill();

  ctx.restore();
};

/** 4. renderPincerSnap (pincer_snap — Heavy Clamping Crustacean/Beetle Pincers + Cavitation Blast) */
export const renderPincerSnap: SkillRenderer = ({ ctx, palette, x, y, dir, u, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ps = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);
  const openAngle = 0.05 + 0.34 * Math.abs(Math.cos(u * Math.PI * 3));

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Explosive cavitation shock-bubble bloom centered at (38*ps, 0)
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 38 * ps, 0, 52 * ps, hexToRgba(secondary, 0.52), hexToRgba(primary, 0.28));

  // Pass 2 ('source-over'): Heavy articulated upper & lower armored pincer claws bowing outward
  ctx.globalCompositeOperation = 'source-over';
  const drawArticulatedPincer = (isUpper: boolean) => {
    const sgn = isUpper ? -1 : 1;
    ctx.save();
    ctx.translate(-26 * ps, sgn * 6 * ps);
    ctx.rotate(sgn * openAngle);

    const shellGrad = ctx.createLinearGradient(0, sgn * -30 * ps, 78 * ps, sgn * 10 * ps);
    shellGrad.addColorStop(0, primary);
    shellGrad.addColorStop(0.5, secondary);
    shellGrad.addColorStop(1, accent);

    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(14 * ps, sgn * 46 * ps, 60 * ps, sgn * 44 * ps, 78 * ps, sgn * 4 * ps);
    ctx.bezierCurveTo(52 * ps, sgn * 14 * ps, 20 * ps, sgn * 8 * ps, 0, 0);
    ctx.closePath();
    ctx.fill();

    // 3 sharp triangular inner clamping teeth
    ctx.fillStyle = accent;
    for (let t = 0; t < 3; t++) {
      const tx = (24 + t * 16) * ps;
      const ty = sgn * (14 - t * 2) * ps;
      ctx.beginPath();
      ctx.moveTo(tx - 4 * ps, ty);
      ctx.lineTo(tx + 2 * ps, ty - sgn * 8 * ps);
      ctx.lineTo(tx + 6 * ps, ty);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.0 * ps;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2 * ps;
    ctx.beginPath();
    ctx.moveTo(10 * ps, sgn * 12 * ps);
    ctx.bezierCurveTo(28 * ps, sgn * 38 * ps, 64 * ps, sgn * 32 * ps, 74 * ps, sgn * 4 * ps);
    ctx.stroke();

    ctx.restore();
  };

  drawArticulatedPincer(true);
  drawArticulatedPincer(false);

  // Pass 3 ('screen'): 3-4 concentric expanding cavitation pressure rings + sharp forward-pointing lance plume
  const ringCount = tier >= 4 ? 4 : 3;
  for (let r = 0; r < ringCount; r++) {
    const rx = (38 + r * 12) * ps;
    ctx.globalAlpha = (1 - r * 0.2) * 0.75;
    ctx.beginPath();
    ctx.ellipse(rx, 0, (14 + r * 6) * ps, (26 + r * 8) * ps, 0, 0, TAU);
    strokeDoublePass(ctx, secondary, 3.0 * ps, 0.55, primary, 1.4 * ps, 0.85);
  }

  if (tier >= 3) {
    const jetGrad = ctx.createLinearGradient(32 * ps, 0, 96 * ps, 0);
    jetGrad.addColorStop(0, 'rgba(0,0,0,0)');
    jetGrad.addColorStop(0.3, hexToRgba(primary, 0.55));
    jetGrad.addColorStop(1, hexToRgba(secondary, 0.9));

    ctx.fillStyle = jetGrad;
    ctx.beginPath();
    ctx.moveTo(32 * ps, -12 * ps);
    ctx.quadraticCurveTo(68 * ps, -4 * ps, 96 * ps, 0);
    ctx.quadraticCurveTo(68 * ps, 4 * ps, 32 * ps, 12 * ps);
    ctx.closePath();
    ctx.fill();
  }

  // Pass 4 ('lighter'): Crisp #ffffff cavitation core flash ring/star + organic sine-scattered glowing bubbles & shards
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 38 * ps, 0, 18 * ps, 18 * ps, nowSec * 15);
  ctx.fill();

  const bubbleCount = tier >= 4 ? 14 : 8;
  for (let b = 0; b < bubbleCount; b++) {
    const angle = (b / bubbleCount) * TAU + nowSec * 4;
    const dist = (18 + (b % 4) * 8) * ps;
    const bx = 38 * ps + Math.cos(angle) * dist;
    const by = Math.sin(angle) * dist * 0.8;
    ctx.fillStyle = b % 3 === 0 ? '#ffffff' : secondary;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(bx, by, (2.2 + (b % 2)) * ps, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

/** 5. renderWingFeathers (wing_feathers — Sweeping Spectral Wing-Gusts & Wide V-Chevron Barrage) */
export const renderWingFeathers: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ws = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Grand sweeping spectral wings with scalloped primary tips + wing-gust crescents
  ctx.globalCompositeOperation = 'screen';
  if (tier >= 3) {
    const wingGrad = ctx.createLinearGradient(-68 * ws, -82 * ws, 12 * ws, 82 * ws);
    wingGrad.addColorStop(0, hexToRgba(primary, 0.55));
    wingGrad.addColorStop(1, hexToRgba(secondary, 0.4));

    for (const sgn of [-1, 1]) {
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.moveTo(12 * ws, 0);
      ctx.quadraticCurveTo(-20 * ws, sgn * 50 * ws, -68 * ws, sgn * 82 * ws);
      ctx.quadraticCurveTo(-40 * ws, sgn * 40 * ws, -30 * ws, sgn * 24 * ws);
      ctx.quadraticCurveTo(-50 * ws, sgn * 12 * ws, -20 * ws, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  const gustCount = tier >= 4 ? 4 : 3;
  for (let g = 0; g < gustCount; g++) {
    const gr = (32 + g * 18) * ws;
    ctx.globalAlpha = (1 - g * 0.2) * 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, gr, -0.85, 0.85);
    strokeDoublePass(ctx, secondary, 3.2 * ws, 0.55, primary, 1.4 * ws, 0.85);
  }

  // Pass 2 ('source-over'): Wide V-chevron feather barrage across the sky
  ctx.globalCompositeOperation = 'source-over';
  const featherCount = tier >= 4 ? 10 : tier === 3 ? 7 : 5;
  for (let i = 0; i < featherCount; i++) {
    const frac = (i - (featherCount - 1) / 2) / Math.max(1, (featherCount - 1) / 2);
    const fx = (1 - Math.abs(frac) * 0.72) * 48 * ws - (i % 2) * 16 * ws;
    const fy = frac * 72 * ws;
    const flutter = Math.sin(nowSec * 18 + i) * 4 * ws;
    const bankAngle = frac * 0.22;

    ctx.save();
    ctx.translate(fx + flutter, fy);
    ctx.rotate(bankAngle);

    const fGrad = ctx.createLinearGradient(-18 * ws, 0, 36 * ws, 0);
    fGrad.addColorStop(0, primary);
    fGrad.addColorStop(0.5, secondary);
    fGrad.addColorStop(1, accent);

    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-18 * ws, 0);
    ctx.quadraticCurveTo(0, -9 * ws, 36 * ws, 0);
    ctx.quadraticCurveTo(0, 9 * ws, -18 * ws, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4 * ws;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8 * ws;
    ctx.beginPath();
    ctx.moveTo(-16 * ws, 0);
    ctx.lineTo(32 * ws, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Pass 3 ('screen'): Individual tapered trailing wind-ribbons (-48*ws behind each feather)
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < featherCount; i++) {
    const frac = (i - (featherCount - 1) / 2) / Math.max(1, (featherCount - 1) / 2);
    const fx = (1 - Math.abs(frac) * 0.72) * 48 * ws - (i % 2) * 16 * ws;
    const fy = frac * 72 * ws;
    const bankAngle = frac * 0.22;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(bankAngle);
    ctx.strokeStyle = hexToRgba(secondary, 0.75);
    ctx.lineWidth = 2.0 * ws;
    ctx.beginPath();
    ctx.moveTo(-18 * ws, 0);
    ctx.lineTo(-48 * ws, frac * 16 * ws);
    ctx.stroke();
    ctx.restore();
  }

  // Pass 4 ('lighter'): Crisp #ffffff razor rim highlight + sparkling 4-point tip glints
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < featherCount; i++) {
    const frac = (i - (featherCount - 1) / 2) / Math.max(1, (featherCount - 1) / 2);
    const fx = (1 - Math.abs(frac) * 0.72) * 48 * ws - (i % 2) * 16 * ws;
    const fy = frac * 72 * ws;
    const bankAngle = frac * 0.22;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(bankAngle);
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, 32 * ws, 0, 7 * ws, 7 * ws, 0);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
};
