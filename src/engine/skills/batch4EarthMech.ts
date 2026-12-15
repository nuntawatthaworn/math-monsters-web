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

/** 1. renderRockQuake (rock_quake — Erupting Tectonic Spires & Molten-Cracked Boulder) */
export const renderRockQuake: SkillRenderer = ({ ctx, palette, x, y, dir, u, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const rs = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);
  const floatY = -Math.sin(u * Math.PI) * 18 * rs;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 12 * rs, 62 * rs, hexToRgba(primary, 0.44), hexToRgba(secondary, 0.22));

  for (let s = 0; s < 3; s++) {
    const swR = (52 + s * 18) * rs;
    const swH = (14 + s * 4) * rs;
    ctx.globalAlpha = (1 - s * 0.25) * 0.7;
    ctx.beginPath();
    ctx.ellipse(0, 26 * rs, swR, swH, 0, 0, TAU);
    strokeDoublePass(ctx, secondary, 3.2 * rs, 0.55, primary, 1.4 * rs, 0.85);
  }

  ctx.globalCompositeOperation = 'source-over';
  const spireCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  for (let i = 0; i < spireCount; i++) {
    const spX = (-56 + (i * 23)) * rs;
    const spH = (38 + (i % 3) * 12) * rs;
    const spW = (12 + (i % 2) * 5) * rs;

    const spireGrad = ctx.createLinearGradient(spX, 26 * rs, spX, 26 * rs - spH);
    spireGrad.addColorStop(0, '#44403c');
    spireGrad.addColorStop(0.5, primary);
    spireGrad.addColorStop(1, secondary);

    ctx.fillStyle = spireGrad;
    ctx.beginPath();
    ctx.moveTo(spX - spW, 26 * rs);
    ctx.lineTo(spX + Math.sin(i) * 6 * rs, 26 * rs - spH);
    ctx.lineTo(spX + spW, 26 * rs);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4 * rs;
    ctx.stroke();
  }

  const bolX = 14 * rs;
  const bolY = -12 * rs + floatY;
  const bolR = (30 + (tier >= 4 ? 6 : 0)) * rs;
  const bolRot = nowSec * 9 * dir;

  ctx.save();
  ctx.translate(bolX, bolY);
  ctx.rotate(bolRot);

  const bolGrad = ctx.createLinearGradient(-bolR, -bolR, bolR, bolR);
  bolGrad.addColorStop(0, '#44403c');
  bolGrad.addColorStop(0.5, primary);
  bolGrad.addColorStop(1, '#1c1917');

  ctx.fillStyle = bolGrad;
  ctx.beginPath();
  for (let f = 0; f < 7; f++) {
    const ang = (f / 7) * TAU;
    const fr = bolR * (0.82 + (f % 2) * 0.22);
    const fx = Math.cos(ang) * fr;
    const fy = Math.sin(ang) * fr;
    if (f === 0) ctx.moveTo(fx, fy);
    else ctx.lineTo(fx, fy);
  }
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.5 * rs;
  ctx.beginPath();
  ctx.moveTo(-bolR * 0.6, -bolR * 0.4);
  ctx.lineTo(0, bolR * 0.1);
  ctx.lineTo(bolR * 0.5, -bolR * 0.3);
  ctx.moveTo(0, bolR * 0.1);
  ctx.lineTo(-bolR * 0.4, bolR * 0.6);
  ctx.stroke();

  ctx.restore();

  ctx.globalCompositeOperation = 'lighter';
  const shardCount = tier >= 4 ? 16 : tier === 3 ? 12 : 8;
  for (let s = 0; s < shardCount; s++) {
    const sa = (s / shardCount) * TAU + nowSec * 5;
    const sr = (24 + (s % 5) * 10) * rs;
    const sx = bolX + Math.cos(sa) * sr;
    const sy = bolY + Math.sin(sa) * sr * 0.8;
    ctx.fillStyle = s % 2 === 0 ? accent : '#fde047';
    ctx.beginPath();
    ctx.arc(sx, sy, (2.2 + (s % 2)) * rs, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

/** 2. renderWaferQuake (wafer_quake — Choco Bear Paw Slam & Golden Wafer-Armor Shield) */
export const renderWaferQuake: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ws = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 58 * ws, hexToRgba(secondary, 0.45), hexToRgba(primary, 0.25));

  ctx.save();
  ctx.rotate(-0.15);
  ctx.beginPath();
  ctx.ellipse(0, 0, 48 * ws, 22 * ws, 0, 0, TAU);
  strokeDoublePass(ctx, secondary, 3.5 * ws, 0.6, primary, 1.5 * ws, 0.9);
  ctx.restore();

  ctx.globalCompositeOperation = 'source-over';
  if (tier >= 4) {
    ctx.save();
    ctx.rotate(nowSec * 6 * dir);
    const halfSize = 38 * ws;

    const waferGrad = ctx.createLinearGradient(-halfSize, -halfSize, halfSize, halfSize);
    waferGrad.addColorStop(0, '#fde68a');
    waferGrad.addColorStop(0.5, '#f59e0b');
    waferGrad.addColorStop(1, '#b45309');

    ctx.fillStyle = waferGrad;
    ctx.beginPath();
    ctx.roundRect(-halfSize, -halfSize, halfSize * 2, halfSize * 2, 12 * ws);
    ctx.fill();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3.5 * ws;
    ctx.stroke();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5 * ws;
    for (let i = -2; i <= 2; i++) {
      const pos = i * 12 * ws;
      ctx.beginPath();
      ctx.moveTo(pos, -halfSize + 4 * ws);
      ctx.lineTo(pos, halfSize - 4 * ws);
      ctx.moveTo(-halfSize + 4 * ws, pos);
      ctx.lineTo(halfSize - 4 * ws, pos);
      ctx.stroke();
    }

    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(-halfSize, -halfSize);
    ctx.lineTo(halfSize, -halfSize);
    ctx.lineTo(halfSize, -halfSize + 16 * ws);
    ctx.quadraticCurveTo(halfSize * 0.5, -halfSize + 28 * ws, 0, -halfSize + 16 * ws);
    ctx.quadraticCurveTo(-halfSize * 0.5, -halfSize + 32 * ws, -halfSize, -halfSize + 16 * ws);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  } else {
    const pawR = 42 * ws;
    const pawGrad = ctx.createRadialGradient(-10 * ws, -10 * ws, 2, 0, 0, pawR);
    pawGrad.addColorStop(0, '#78350f');
    pawGrad.addColorStop(0.5, '#451a03');
    pawGrad.addColorStop(1, primary);

    ctx.fillStyle = pawGrad;
    ctx.beginPath();
    ctx.arc(0, 0, pawR, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3.0 * ws;
    ctx.stroke();

    for (let t = 0; t < 4; t++) {
      const ta = ((t - 1.5) / 3.5) * 0.9 - Math.PI * 0.5;
      const tx = Math.cos(ta) * (pawR * 0.62);
      const ty = Math.sin(ta) * (pawR * 0.62) - 6 * ws;

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 8 * ws, 11 * ws, ta, 0, TAU);
      ctx.fill();
    }
  }

  const crumbCount = tier >= 4 ? 14 : tier === 3 ? 10 : 6;
  for (let c = 0; c < crumbCount; c++) {
    const ca = (c / crumbCount) * TAU + nowSec * 4;
    const cr = (36 + (c % 4) * 12) * ws;
    const cx = Math.cos(ca) * cr;
    const cy = Math.sin(ca) * cr * 0.8;

    ctx.fillStyle = c % 2 === 0 ? accent : '#78350f';
    ctx.beginPath();
    ctx.arc(cx, cy, (3 + (c % 3)) * ws, 0, TAU);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, -12 * ws, -14 * ws, 10 * ws, 10 * ws, 0);
  ctx.fill();

  const glintCount = tier >= 4 ? 9 : tier === 3 ? 7 : 5;
  for (let g = 0; g < glintCount; g++) {
    const ga = nowSec * 6 + (g / glintCount) * TAU;
    const gr = (30 + (g % 3) * 14) * ws;
    const gx = Math.cos(ga) * gr;
    const gy = Math.sin(ga) * gr * 0.8;
    ctx.fillStyle = accent;
    drawFourPointStar(ctx, gx, gy, 6 * ws, 6 * ws, ga);
    ctx.fill();
  }

  ctx.restore();
};

/** 3. renderSteamCannon (steam_cannon — Heavy Factory Gears & Pressurized Steam Rings) */
export const renderSteamCannon: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ss = sc * (tier >= 4 ? 1.5 : tier === 3 ? 1.35 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  const drawFactoryGear = (
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    teeth: number,
    rot: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    const gearGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
    gearGrad.addColorStop(0, '#d97706');
    gearGrad.addColorStop(0.5, primary);
    gearGrad.addColorStop(1, '#451a03');

    ctx.fillStyle = gearGrad;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.0 * ss;
    ctx.beginPath();
    const step = TAU / (teeth * 2);
    for (let i = 0; i < teeth * 2; i++) {
      const ang = i * step;
      const rad = i % 2 === 0 ? outerR : outerR * 0.78;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const hubGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, innerR);
    hubGrad.addColorStop(0, '#ffffff');
    hubGrad.addColorStop(0.4, '#fde047');
    hubGrad.addColorStop(1, '#f97316');

    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, TAU);
    ctx.fill();

    ctx.restore();
  };

  ctx.globalCompositeOperation = 'screen';
  const ringCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  for (let r = 0; r < ringCount; r++) {
    const rx = (10 - r * 22) * ss;
    const rw = (16 + r * 8) * ss;
    const rh = (28 + r * 12) * ss;

    const steamGrad = ctx.createRadialGradient(rx, 0, 1, rx, 0, rh);
    steamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
    steamGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');

    ctx.fillStyle = steamGrad;
    ctx.beginPath();
    ctx.ellipse(rx, 0, rw * 0.4, rh, 0, 0, TAU);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'source-over';
  drawFactoryGear(14 * ss, 0, 36 * ss, 12 * ss, 10, nowSec * 8 * dir);

  if (tier >= 3) {
    drawFactoryGear(-18 * ss, -24 * ss, 18 * ss, 6 * ss, 8, -nowSec * 14 * dir);
    drawFactoryGear(-18 * ss, 24 * ss, 18 * ss, 6 * ss, 8, -nowSec * 14 * dir);
  }

  ctx.globalCompositeOperation = 'screen';
  const jetGrad = ctx.createLinearGradient(26 * ss, 0, 72 * ss, 0);
  jetGrad.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  jetGrad.addColorStop(0.4, hexToRgba(secondary, 0.5));
  jetGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');

  ctx.fillStyle = jetGrad;
  ctx.beginPath();
  ctx.moveTo(26 * ss, 0);
  ctx.lineTo(72 * ss, -24 * ss);
  ctx.lineTo(72 * ss, 24 * ss);
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  const sparkCount = tier >= 4 ? 18 : tier === 3 ? 12 : 8;
  for (let s = 0; s < sparkCount; s++) {
    const ang = (s / sparkCount) * TAU + Math.sin(s * 2.7) * 3;
    const dist = (16 + (s % 4) * 12) * ss;
    const sx = 20 * ss + Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist * 0.8;

    ctx.fillStyle = s % 3 === 0 ? '#fde047' : '#fb923c';
    ctx.beginPath();
    ctx.arc(sx, sy, (2 + (s % 2)) * ss, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

/** 4. renderCyberBlades (cyber_blades — Holo-HUD Targeting Reticle & Detached Plasma Sabers) */
export const renderCyberBlades: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const cs = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, -6 * cs, 0, 48 * cs, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.22));

  ctx.save();
  ctx.translate(-6 * cs, 0);
  ctx.rotate(nowSec * 5);

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.0 * cs;
  ctx.setLineDash([14 * cs, 8 * cs]);
  ctx.beginPath();
  ctx.arc(0, 0, 38 * cs, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(-nowSec * 8);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4 * cs;
  ctx.beginPath();
  ctx.arc(0, 0, 26 * cs, 0, TAU);
  ctx.stroke();

  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * TAU + Math.PI / 4;
    const bx = Math.cos(ba) * 38 * cs;
    const by = Math.sin(ba) * 38 * cs;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(bx, by, 3 * cs, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.globalCompositeOperation = 'source-over';
  const drawCyberBlade = (bx: number, by: number, length: number) => {
    ctx.save();
    ctx.translate(bx, by);

    const bladeGrad = ctx.createLinearGradient(-length * 0.5, 0, length * 0.5, 0);
    bladeGrad.addColorStop(0, '#1e293b');
    bladeGrad.addColorStop(0.3, primary);
    bladeGrad.addColorStop(0.8, secondary);
    bladeGrad.addColorStop(1, accent);

    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(-length * 0.5, 0);
    ctx.lineTo(-length * 0.3, -4 * cs);
    ctx.lineTo(length * 0.5, 0);
    ctx.lineTo(-length * 0.3, 4 * cs);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2 * cs;
    ctx.stroke();

    ctx.restore();
  };

  if (tier >= 4) {
    drawCyberBlade(34 * cs, 0, 56 * cs);
    drawCyberBlade(8 * cs, -26 * cs, 46 * cs);
    drawCyberBlade(8 * cs, 26 * cs, 46 * cs);
    drawCyberBlade(-16 * cs, -50 * cs, 38 * cs);
    drawCyberBlade(-16 * cs, 50 * cs, 38 * cs);
  } else if (tier >= 3) {
    drawCyberBlade(24 * cs, 0, 56 * cs);
    drawCyberBlade(-6 * cs, -28 * cs, 46 * cs);
    drawCyberBlade(-6 * cs, 28 * cs, 46 * cs);
  } else {
    drawCyberBlade(12 * cs, 0, 56 * cs);
  }

  ctx.globalCompositeOperation = 'screen';
  for (let s = 0; s < 6; s++) {
    const sx = (-20 - s * 14) * cs;
    const sy = (s % 2 === 0 ? -1 : 1) * ((s % 3) * 16) * cs;
    ctx.fillStyle = secondary;
    ctx.fillRect(sx, sy, 12 * cs, 2.5 * cs);
  }

  if (tier >= 4) {
    const tethers = drawJaggedPoints(34 * cs, 0, -16 * cs, -50 * cs, 5, 8 * cs, 101, nowSec * 25);
    tracePath(ctx, tethers);
    strokeDoublePass(ctx, secondary, 2.5 * cs, 0.6, accent, 1.2 * cs, 0.9);
  }

  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5 * cs;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(34 * cs, 0);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, tier >= 4 ? 34 * cs : 12 * cs, 0, 10 * cs, 10 * cs, 0);
  ctx.fill();

  ctx.restore();
};

/** renderMagmaEruption (magma_eruption — Volcanic lava fissures, rising magma orbs & ember sparks). Tier 2-4 scale up. */
export const renderMagmaEruption: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const rs = sc * (tier >= 4 ? 1.5 : tier === 3 ? 1.25 : 1.0);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Deep magma glow rising from below the target point.
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 22 * rs, 68 * rs, hexToRgba(primary, 0.44), hexToRgba('#7f1d1d', 0.22));

  // Pass 2 ('source-over'): Glowing fissure cracks radiating outward on the ground.
  ctx.globalCompositeOperation = 'source-over';
  const crackCount = tier >= 4 ? 6 : tier === 3 ? 4 : 3;
  for (let c = 0; c < crackCount; c++) {
    const ca = (c / crackCount) * TAU;
    const cr = (14 + (c % 3) * 10) * rs;
    const cx = Math.cos(ca) * (18 + c * 13) * rs;
    const cy = Math.sin(ca) * (10 + c * 7) * rs;
    const crackGrad = ctx.createLinearGradient(cx, cy, cx + Math.cos(ca) * cr, cy + Math.sin(ca) * cr);
    crackGrad.addColorStop(0, '#110a0a');
    crackGrad.addColorStop(0.5, primary);
    crackGrad.addColorStop(1, secondary);
    ctx.strokeStyle = crackGrad;
    ctx.lineWidth = (2.8 - c * 0.25) * rs;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ca) * cr, cy + Math.sin(ca) * cr);
    ctx.stroke();
  }

  // Pass 3 ('lighter'): Rising magma orbs drifting up along the fissures.
  const orbCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  for (let o = 0; o < orbCount; o++) {
    const of = (nowSec * 2 + o / orbCount) % 1;
    const oa = (o / orbCount) * TAU;
    const ox = Math.cos(oa) * (28 + o * 15) * rs * (1 - of * 0.5);
    const oy = Math.sin(oa) * (18 + o * 11) * rs * (1 - of * 0.5) - of * 42 * rs;
    const orad = (6 + o * 2) * rs * (1 - of * 0.4);
    ctx.globalAlpha = (1 - of) * 0.92;
    const orbGrad = ctx.createRadialGradient(ox, oy, 1, ox, oy, orad);
    orbGrad.addColorStop(0, accent);
    orbGrad.addColorStop(0.45, primary);
    orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(ox, oy, orad, 0, TAU);
    ctx.fill();
  }

  // Pass 4 ('screen'): Expanding heat rings at the eruption center.
  const ringCount = tier >= 4 ? 4 : tier === 3 ? 3 : 2;
  for (let r = 0; r < ringCount; r++) {
    const phase = (nowSec * 3 + r / ringCount) % 1;
    const rr = phase * 52 * rs;
    ctx.globalAlpha = (1 - phase) * 0.72;
    ctx.beginPath();
    ctx.arc(0, 26 * rs, rr, 0, TAU);
    strokeDoublePass(ctx, secondary, 3 * rs, 0.5, accent, 1.2 * rs, 0.85);
  }

  // Pass 5 ('lighter'): Floating ember sparks drifting upward and fading.
  const sparkCount = tier >= 4 ? 12 : tier === 3 ? 9 : 6;
  ctx.lineCap = 'round';
  for (let s = 0; s < sparkCount; s++) {
    const sf = (nowSec * 1.5 + s / sparkCount) % 1;
    const sa = (s / sparkCount) * TAU;
    const sx = Math.cos(sa) * (12 + s * 9) * rs * sf;
    const sy = Math.sin(sa) * (10 + s * 7) * rs * sf - sf * 48 * rs;
    ctx.globalAlpha = Math.sin(sf * Math.PI) * 0.92;
    ctx.strokeStyle = s % 2 === 0 ? accent : '#ffffff';
    ctx.lineWidth = (1.6 - sf * 0.9) * rs;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - Math.cos(sa) * 7 * rs * sf, sy - Math.sin(sa) * 7 * rs * sf);
    ctx.stroke();
  }

  ctx.restore();
};
