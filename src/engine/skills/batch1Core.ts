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

/** Stage 1: Cute glossy translucent elemental slime/orb with bouncy droplets & star-glints. */
export const renderJellyOrb: SkillRenderer = ({ ctx, palette, x, y, dir, u, nowSec }) => {
  const { primary, secondary, accent, scale: sc } = palette;

  ctx.save();
  // 6 bouncy trailing mini-droplets in world space with white specular dots
  for (let k = 6; k >= 1; k--) {
    const lag = k * 13 * sc;
    const tx = x - dir * lag;
    const ty =
      y + Math.sin(nowSec * 22 + k * 1.35) * 6.5 * sc - Math.sin(u * Math.PI) * (12 - k * 1.6);
    const dr = (14.5 - k * 1.7) * sc;
    const dropGrad = ctx.createRadialGradient(tx - dr * 0.28, ty - dr * 0.28, 1, tx, ty, dr);
    dropGrad.addColorStop(0, '#ffffff');
    dropGrad.addColorStop(0.4, secondary);
    dropGrad.addColorStop(1, primary);

    ctx.globalAlpha = 0.78 - k * 0.095;
    ctx.fillStyle = dropGrad;
    ctx.beginPath();
    ctx.arc(tx, ty, dr, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = 0.9 - k * 0.1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tx - dr * 0.32, ty - dr * 0.32, Math.max(1.2, dr * 0.25), 0, TAU);
    ctx.fill();
  }

  // 3 floating micro-bubbles drifting above
  for (let b = 0; b < 3; b++) {
    const bx = x - dir * (16 + b * 22) * sc;
    const by = y - (18 + b * 9) * sc + Math.cos(nowSec * 16 + b * 2.1) * 4.5 * sc;
    const br = (5 - b * 1.0) * sc;
    ctx.globalAlpha = 0.68 - b * 0.14;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * sc;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.stroke();
  }

  // Main wobbling jelly orb (~1.3x bigger: r = 27 * sc)
  ctx.globalAlpha = 1;
  ctx.translate(x, y - Math.sin(u * Math.PI) * 14);
  const wob = Math.sin(nowSec * 24) * 0.14;
  ctx.scale(dir * (1 + wob), 1 - wob);
  const r = 27 * sc;

  // Pass 1: Lush outer halo
  ctx.globalCompositeOperation = 'lighter';
  radialBloom(ctx, 0, 0, r * 1.95, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.34));

  // Pass 2: Glossy translucent radial-gradient body + soft white rim
  ctx.globalCompositeOperation = 'source-over';
  const bodyGrad = ctx.createRadialGradient(-r * 0.24, -r * 0.26, 2, 0, 0, r);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.3, hexToRgba(secondary, 0.94));
  bodyGrad.addColorStop(0.82, hexToRgba(primary, 0.9));
  bodyGrad.addColorStop(1, hexToRgba(primary, 0.74));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 2.0 * sc;
  ctx.stroke();

  // Twin curling pastel Bezier ribbon wisps around the orb
  ctx.globalCompositeOperation = 'lighter';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, sgn * r * 0.25);
    ctx.bezierCurveTo(
      -r * 0.2,
      sgn * r * 1.18,
      r * 0.68,
      sgn * r * 0.85,
      r * 0.92,
      -sgn * r * 0.15
    );
    strokeDoublePass(ctx, secondary, 3.2 * sc, 0.52, '#ffffff', 1.1 * sc, 0.85);
  }

  // Pass 3: Soft inner pastel glowing nucleus
  radialBloom(
    ctx,
    r * 0.06,
    r * 0.08,
    r * 0.56,
    hexToRgba('#ffffff', 0.56),
    hexToRgba(secondary, 0.36)
  );

  // Pass 4: Dual glossy specular highlights + 4 sparkling orbiting 4-point star-glints
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.34, r * 0.28, r * 0.14, -0.55, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-r * 0.52, -r * 0.08, r * 0.095, 0, TAU);
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  for (let g = 0; g < 4; g++) {
    const ga = nowSec * 4.8 + (g / 4) * TAU;
    const gr = r * (1.24 + (g % 2) * 0.18);
    const gx = Math.cos(ga) * gr;
    const gy = Math.sin(ga) * gr * 0.82;
    const starR = (5.5 + (g % 2) * 2.5) * sc * (0.75 + 0.25 * Math.sin(nowSec * 14 + g));
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = g % 2 === 0 ? '#ffffff' : accent;
    drawFourPointStar(ctx, gx, gy, starR, starR, ga * 0.5);
    ctx.fill();
  }
  ctx.restore();
};

/** Multi-layered roaring flame comet/plume with saturated orange-gold flames & dragon wing plumes. */
export const renderFireBreath: SkillRenderer = ({ ctx, effect, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const R = Math.min((effect.fireballRadius ?? 28 * sc) * 1.48, 54 * sc);
  const reach = tier >= 4 ? 4.5 : tier === 3 ? 3.9 : 3.4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1: Saturated crimson-orange outer bloom + 'source-over' deep crimson outer envelope
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, R * 0.1, 0, R * 2.25, hexToRgba(secondary, 0.45), hexToRgba(primary, 0.36));

  ctx.globalCompositeOperation = 'source-over';
  const envWave = Math.sin(nowSec * 19) * 0.22 * R;
  const envGrad = ctx.createLinearGradient(-reach * R, 0, R * 1.08, 0);
  envGrad.addColorStop(0, 'rgba(127, 29, 29, 0)');
  envGrad.addColorStop(0.28, hexToRgba('#7f1d1d', 0.82));
  envGrad.addColorStop(0.68, hexToRgba(primary, 0.9));
  envGrad.addColorStop(1, hexToRgba(secondary, 0.92));
  ctx.fillStyle = envGrad;
  ctx.beginPath();
  ctx.moveTo(-reach * R, envWave);
  ctx.bezierCurveTo(-reach * 0.56 * R, -1.32 * R + envWave, R * 0.68, -1.38 * R, R * 1.08, 0);
  ctx.bezierCurveTo(R * 0.68, 1.38 * R, -reach * 0.56 * R, 1.32 * R + envWave, -reach * R, envWave);
  ctx.closePath();
  ctx.fill();

  // Tier 3-4 swept-back dragon wing/mane flame plumes ('source-over' for crisp silhouette)
  if (tier >= 3) {
    const plumeScale = tier >= 4 ? 1.24 : 1.0;
    for (const sgn of [-1, 1]) {
      const pGrad = ctx.createLinearGradient(-2.1 * R * plumeScale, sgn * 1.6 * R, 0.6 * R, 0);
      pGrad.addColorStop(0, 'rgba(127, 29, 29, 0)');
      pGrad.addColorStop(0.45, hexToRgba(primary, 0.88));
      pGrad.addColorStop(1, hexToRgba(secondary, 0.92));
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(0.62 * R, sgn * 0.2 * R);
      ctx.quadraticCurveTo(
        -0.1 * R,
        sgn * 1.55 * R * plumeScale,
        -2.05 * R * plumeScale,
        sgn * 1.48 * R * plumeScale
      );
      ctx.quadraticCurveTo(
        -0.65 * R,
        sgn * 0.82 * R * plumeScale,
        0.18 * R,
        sgn * 0.08 * R
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  // Pass 2: Layered undulating orange-gold flame tongues using 'screen' (prevents white washout)
  ctx.globalCompositeOperation = 'screen';
  const tongues = tier >= 4 ? 6 : tier === 3 ? 5 : 4;
  for (let i = 0; i < tongues; i++) {
    const frac = (i - (tongues - 1) / 2) / Math.max(1, (tongues - 1) / 2);
    const tailX = (-reach + Math.abs(frac) * 0.55) * R;
    const sweep = Math.sin(nowSec * 22 + i * 1.75) * 0.28 * R;
    const tipX = (1.0 - Math.abs(frac) * 0.16) * R;
    const widthMul = 0.84 - Math.abs(frac) * 0.2;

    const tg = ctx.createLinearGradient(tailX, 0, tipX, 0);
    tg.addColorStop(0, 'rgba(0,0,0,0)');
    tg.addColorStop(0.36, hexToRgba(primary, 0.84));
    tg.addColorStop(0.74, hexToRgba(secondary, 0.9));
    tg.addColorStop(1, hexToRgba(accent, 0.94));

    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tailX, frac * 0.52 * R + sweep);
    ctx.bezierCurveTo(
      -R * 1.35,
      (frac * 0.42 - widthMul) * R + sweep,
      R * 0.52,
      (frac * 0.25 - widthMul * 0.9) * R,
      tipX,
      frac * 0.1 * R
    );
    ctx.bezierCurveTo(
      R * 0.52,
      (frac * 0.25 + widthMul * 0.9) * R,
      -R * 1.1,
      (frac * 0.42 + widthMul) * R + sweep,
      tailX,
      frac * 0.52 * R + sweep
    );
    ctx.closePath();
    ctx.fill();
  }

  // Tier 3-4 twin spiraling ember ribbons
  if (tier >= 3) {
    ctx.globalCompositeOperation = 'lighter';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      const segs = 14;
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const rx = (0.72 - f * reach * 0.88) * R;
        const ry = sgn * Math.sin(f * Math.PI * 2.6 + nowSec * 18) * (0.28 + f * 0.62) * R;
        if (s === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      strokeDoublePass(ctx, primary, 3.6, 0.65, accent, 1.4, 0.9);
    }
  }

  // Pass 3: Sleek narrow tapered white-hot spear core (max half-height +/-0.26*R, reaching +1.18*R)
  ctx.globalCompositeOperation = 'lighter';
  const coreTip = 1.18 * R;
  const coreGrad = ctx.createLinearGradient(-1.55 * R, 0, coreTip, 0);
  coreGrad.addColorStop(0, 'rgba(0,0,0,0)');
  coreGrad.addColorStop(0.45, hexToRgba(accent, 0.78));
  coreGrad.addColorStop(0.84, '#ffffff');
  coreGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(-1.55 * R, 0);
  ctx.bezierCurveTo(-0.5 * R, -0.26 * R, 0.48 * R, -0.22 * R, coreTip, 0);
  ctx.bezierCurveTo(0.48 * R, 0.22 * R, -0.5 * R, 0.26 * R, -1.55 * R, 0);
  ctx.closePath();
  ctx.fill();

  // Pass 4: Expanding tilted heat-wave rings + glowing ember sparks & dots
  const ringCount = tier >= 4 ? 4 : tier === 3 ? 3 : 2;
  for (let rIdx = 0; rIdx < ringCount; rIdx++) {
    const phase = (nowSec * 3.1 + rIdx / ringCount) % 1;
    const rxPos = (0.55 - phase * (reach * 0.78)) * R;
    const ringRx = (0.2 + phase * 0.16) * R;
    const ringRy = (0.56 + phase * 0.62) * R;
    ctx.globalAlpha = (1 - phase) * 0.84;
    ctx.beginPath();
    ctx.ellipse(rxPos, 0, ringRx, ringRy, -0.14, 0, TAU);
    strokeDoublePass(ctx, secondary, 3.2, 0.56, '#ffffff', 1.2, 0.9);
  }

  const emberCount = tier >= 4 ? 18 : tier === 3 ? 14 : 10;
  ctx.lineCap = 'round';
  for (let e = 0; e < emberCount; e++) {
    const ef = (nowSec * 1.85 + e / emberCount) % 1;
    const ex = (0.52 - ef * (reach * 0.98)) * R;
    const side = e % 2 === 0 ? 1 : -1;
    const ey = side * (0.28 + ef * 0.9) * R + Math.sin(nowSec * 17 + e * 2.3 + ef * 5) * 0.25 * R;
    const alpha = Math.sin(ef * Math.PI);
    ctx.globalAlpha = alpha * 0.92;
    if (e % 3 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2 * sc, 0, TAU);
      ctx.fill();
    } else {
      ctx.strokeStyle = e % 2 === 0 ? accent : secondary;
      ctx.lineWidth = (2.1 - ef * 0.8) * sc;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 7.5 * sc, ey + side * 2.8 * sc);
      ctx.stroke();
    }
  }
  ctx.restore();
};

/** Luminous surging water leviathan with roaring dragon-wave head, foam crests, & hydro-vortex rings. */
export const renderTidalSerpent: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ds = sc * (tier >= 4 ? 1.62 : tier === 3 ? 1.52 : 1.42);
  const turn = Math.sin(nowSec * 16) * 16 * ds;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1: Soft aqua head bloom
  ctx.globalCompositeOperation = 'lighter';
  radialBloom(ctx, 18 * ds, -4 * ds, 58 * ds, hexToRgba(secondary, 0.42), hexToRgba('#06b6d4', 0.36));

  // Pass 2 ('source-over'): Multi-layered sapphire -> #06b6d4 turquoise -> secondary S-ribbons
  ctx.globalCompositeOperation = 'source-over';
  const mainGrad = ctx.createLinearGradient(-112 * ds, 0, 34 * ds, 0);
  mainGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mainGrad.addColorStop(0.28, hexToRgba(primary, 0.88));
  mainGrad.addColorStop(0.62, hexToRgba('#06b6d4', 0.92));
  mainGrad.addColorStop(1, hexToRgba(secondary, 0.95));

  ctx.fillStyle = mainGrad;
  ctx.beginPath();
  ctx.moveTo(-112 * ds, turn);
  ctx.bezierCurveTo(-64 * ds, turn + 30 * ds, -40 * ds, -42 * ds, 8 * ds, -26 * ds);
  ctx.bezierCurveTo(26 * ds, -20 * ds, 32 * ds, 2 * ds, 14 * ds, 12 * ds);
  ctx.quadraticCurveTo(18 * ds, -10 * ds, -2 * ds, -10 * ds);
  ctx.bezierCurveTo(-30 * ds, -8 * ds, -56 * ds, 34 * ds, -112 * ds, turn);
  ctx.closePath();
  ctx.fill();

  // Counter-phase undertow ribbon
  ctx.globalAlpha = 0.84;
  ctx.fillStyle = mainGrad;
  ctx.beginPath();
  ctx.moveTo(-98 * ds, -turn * 0.92);
  ctx.bezierCurveTo(-60 * ds, -turn - 24 * ds, -24 * ds, 38 * ds, 24 * ds, 10 * ds);
  ctx.bezierCurveTo(-8 * ds, 42 * ds, -48 * ds, 10 * ds, -98 * ds, -turn * 0.92);
  ctx.closePath();
  ctx.fill();

  // Tier 4: 3rd outer surging wave ribbon
  if (tier >= 4) {
    ctx.globalAlpha = 0.74;
    ctx.beginPath();
    ctx.moveTo(-118 * ds, turn * 0.4 + 12 * ds);
    ctx.bezierCurveTo(-70 * ds, 40 * ds, -32 * ds, -30 * ds, 28 * ds, -2 * ds);
    ctx.bezierCurveTo(6 * ds, 28 * ds, -58 * ds, 22 * ds, -118 * ds, turn * 0.4 + 12 * ds);
    ctx.closePath();
    ctx.fill();
  }

  // Swept dorsal & pectoral wave fins
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.moveTo(-18 * ds, -18 * ds);
  ctx.quadraticCurveTo(-34 * ds, -44 * ds, -60 * ds, -40 * ds);
  ctx.quadraticCurveTo(-36 * ds, -26 * ds, -28 * ds, -12 * ds);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-8 * ds, 10 * ds);
  ctx.quadraticCurveTo(-22 * ds, 34 * ds, -48 * ds, 30 * ds);
  ctx.quadraticCurveTo(-26 * ds, 18 * ds, -16 * ds, 8 * ds);
  ctx.closePath();
  ctx.fill();

  // Sculpted wide-jawed roaring horned dragon-wave head at (10..38 * ds)
  ctx.globalAlpha = 0.96;
  const headGrad = ctx.createLinearGradient(8 * ds, -24 * ds, 38 * ds, 14 * ds);
  headGrad.addColorStop(0, primary);
  headGrad.addColorStop(0.55, '#06b6d4');
  headGrad.addColorStop(1, secondary);
  ctx.fillStyle = headGrad;

  // Upper jaw & snout crest
  ctx.beginPath();
  ctx.moveTo(6 * ds, -18 * ds);
  ctx.quadraticCurveTo(24 * ds, -28 * ds, 38 * ds, -12 * ds);
  ctx.lineTo(32 * ds, -2 * ds);
  ctx.lineTo(25 * ds, -6 * ds);
  ctx.lineTo(19 * ds, 0);
  ctx.lineTo(10 * ds, -6 * ds);
  ctx.closePath();
  ctx.fill();

  // Open lower foaming jaw
  ctx.beginPath();
  ctx.moveTo(8 * ds, 2 * ds);
  ctx.lineTo(22 * ds, 4 * ds);
  ctx.lineTo(34 * ds, 12 * ds);
  ctx.quadraticCurveTo(18 * ds, 22 * ds, 4 * ds, 12 * ds);
  ctx.closePath();
  ctx.fill();

  // Swept water-horns (prominent at Tier 3+)
  ctx.fillStyle = secondary;
  const hornReach = tier >= 4 ? -34 : tier >= 3 ? -26 : -16;
  ctx.beginPath();
  ctx.moveTo(14 * ds, -19 * ds);
  ctx.quadraticCurveTo(2 * ds, -42 * ds, hornReach * ds, -40 * ds);
  ctx.quadraticCurveTo(-4 * ds, -27 * ds, 8 * ds, -15 * ds);
  ctx.closePath();
  ctx.fill();

  // Fierce glowing slanted eye slit
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(18 * ds, -11 * ds);
  ctx.lineTo(27 * ds, -14 * ds);
  ctx.lineTo(23 * ds, -8 * ds);
  ctx.closePath();
  ctx.fill();

  // 2 long curling water whiskers sweeping back from snout
  for (const [wy0, wy1, wy2] of [
    [-7, -26, -30],
    [2, -12, -20],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(31 * ds, wy0 * ds);
    ctx.bezierCurveTo(12 * ds, wy1 * ds, -14 * ds, (wy1 + 14) * ds, -40 * ds, wy2 * ds);
    strokeDoublePass(ctx, secondary, 2.4 * ds, 0.65, '#ffffff', 1.0 * ds, 0.92);
  }

  // Pass 3: Full-length luminous spine filament
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(-104 * ds, turn * 0.85);
  ctx.bezierCurveTo(-56 * ds, turn * 0.9 + 20 * ds, -32 * ds, -30 * ds, 26 * ds, -10 * ds);
  strokeDoublePass(ctx, secondary, 4.4 * ds, 0.72, '#ffffff', 1.7 * ds, 0.95);

  // Pass 4: 3 overlapping crashing white sea-foam dorsal crests + spiky snout foam curls
  const crests = [
    [-58, -14, -18, -32],
    [-30, -18, 4, -34],
    [-6, -20, 26, -24],
  ] as const;
  for (const [cx0, cy0, cx1, cy1] of crests) {
    ctx.beginPath();
    ctx.moveTo(cx0 * ds, cy0 * ds);
    ctx.quadraticCurveTo(((cx0 + cx1) * 0.5) * ds, (cy1 - 8) * ds, cx1 * ds, cy1 * ds);
    strokeDoublePass(ctx, accent, 3.2 * ds, 0.68, '#ffffff', 1.4 * ds, 0.95);
  }

  // Spiky snout foam curls
  ctx.beginPath();
  ctx.moveTo(33 * ds, -12 * ds);
  ctx.quadraticCurveTo(42 * ds, -18 * ds, 36 * ds, -24 * ds);
  ctx.moveTo(31 * ds, 11 * ds);
  ctx.quadraticCurveTo(40 * ds, 14 * ds, 35 * ds, 20 * ds);
  strokeDoublePass(ctx, secondary, 2.8 * ds, 0.65, '#ffffff', 1.2 * ds, 0.95);

  // 2 / 3 / 4 swirling broken-arc hydro-vortex rings
  const vortexCount = tier >= 4 ? 4 : tier === 3 ? 3 : 2;
  for (let v = 0; v < vortexCount; v++) {
    const vx = (-v * 26 + 4) * ds;
    const vy = v === 0 ? 0 : v % 2 === 1 ? -turn * 0.36 : turn * 0.52;
    const vr = (16 - v * 2.0) * ds;
    const rot = nowSec * 11 + v * 1.45;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(0.28);
    ctx.globalAlpha = 0.85 - v * 0.12;
    for (let arc = 0; arc < 2; arc++) {
      const a0 = rot + arc * Math.PI;
      ctx.beginPath();
      ctx.ellipse(0, 0, vr * 0.5, vr, 0, a0, a0 + 1.85);
      strokeDoublePass(ctx, secondary, 2.8 * ds, 0.65, '#ffffff', 1.1 * ds, 0.92);
    }
    ctx.restore();
  }

  // 9 / 13 / 18 water droplets & curved mist-spray arcs
  const dropCount = tier >= 4 ? 18 : tier === 3 ? 13 : 9;
  for (let i = 0; i < dropCount; i++) {
    const f = i / dropCount;
    const dx = (30 - f * 124) * ds;
    const dy =
      Math.sin(nowSec * 14 + i * 1.85) * (20 + (i % 3) * 7) * ds + (i % 2 === 0 ? -13 : 13) * ds;
    ctx.globalAlpha = (1 - f * 0.52) * 0.88;
    if (i % 3 === 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4 * ds;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5 * ds, 0.2, 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : accent;
      ctx.beginPath();
      ctx.arc(dx, dy, (2.8 - f * 1.1) * ds, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
};

/** Wide braided storm-corridor lightning lance with sub-forks, origin arcs, and spearhead burst. */
export const renderThunderBolt: SkillRenderer = ({ ctx, effect, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const snapPhase = Math.floor(nowSec * 30);
  const bolts =
    tier >= 4
      ? [-28 * sc, -10 * sc, 10 * sc, 28 * sc]
      : tier === 3
        ? [-11 * sc, 11 * sc]
        : [0];
  const segments = 10 + tier * 2;
  const amp = (18 + tier * 4) * sc;
  const boltAngle = Math.atan2(y - effect.startY, x - effect.startX);

  ctx.save();

  // Origin & spearhead storm blooms in 'screen' so dark arena contrast stays rich
  ctx.globalCompositeOperation = 'screen';
  radialBloom(
    ctx,
    effect.startX,
    effect.startY,
    44 * sc,
    hexToRgba(secondary, 0.45),
    hexToRgba(primary, 0.36)
  );
  radialBloom(ctx, x, y, 64 * sc, hexToRgba(secondary, 0.5), hexToRgba(primary, 0.4));

  // 2 jagged electric vortex arcs orbiting origin
  for (let o = 0; o < 2; o++) {
    const a0 = nowSec * 12 + o * Math.PI;
    const ox0 = effect.startX + Math.cos(a0) * 26 * sc;
    const oy0 = effect.startY + Math.sin(a0) * 26 * sc;
    const ox1 = effect.startX + Math.cos(a0 + 1.45) * 30 * sc;
    const oy1 = effect.startY + Math.sin(a0 + 1.45) * 30 * sc;
    const arcPts = drawJaggedPoints(ox0, oy0, ox1, oy1, 4, 8 * sc, 41 + o * 19, snapPhase);
    tracePath(ctx, arcPts);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    strokeDoublePass(ctx, primary, 3.6 * sc, 0.48, secondary, 1.8 * sc, 0.78);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9 * sc;
    ctx.globalAlpha = 0.88;
    ctx.stroke();
  }

  // Saturated distinct braided arcs: colored halos in 'screen', razor white core in 'lighter'
  const allMainPts: [number, number][][] = [];
  bolts.forEach((oy, bIdx) => {
    const isCenter = bolts.length === 1 || Math.abs(oy) <= 10 * sc;
    const pts = drawJaggedPoints(
      effect.startX,
      effect.startY + oy * 0.42,
      x,
      y + oy * 0.24,
      segments,
      amp,
      bIdx * 31 + 7,
      snapPhase + bIdx * 13
    );
    allMainPts.push(pts);

    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    tracePath(ctx, pts);
    strokeDoublePass(
      ctx,
      primary,
      (isCenter ? 10.5 : 7.5) * sc,
      0.42,
      secondary,
      (isCenter ? 5.2 : 3.6) * sc,
      0.72
    );

    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (isCenter ? 1.3 : 0.9) * sc;
    ctx.globalAlpha = 0.92;
    ctx.stroke();
  });

  // Wide-reaching forked branches (4 / 8 / 12 reaching 36..64 * sc outward; T4 every 3rd spawns sub-fork)
  const branchCount = tier >= 4 ? 12 : tier === 3 ? 8 : 4;
  for (let i = 0; i < branchCount; i++) {
    const sourcePts = allMainPts[i % allMainPts.length];
    const vIdx = Math.max(
      1,
      Math.min(sourcePts.length - 2, Math.floor(((i + 1) / (branchCount + 1)) * (sourcePts.length - 1)))
    );
    const [bx0, by0] = sourcePts[vIdx];
    const side = i % 2 === 0 ? -1 : 1;
    const branchLen = (36 + (i % 4) * 9) * sc;
    const bx1 = bx0 + dir * branchLen * 0.68;
    const by1 = by0 + side * branchLen * 0.82;
    const branchPts = drawJaggedPoints(bx0, by0, bx1, by1, 5, 9 * sc, 91 + i * 13, snapPhase);

    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    tracePath(ctx, branchPts);
    strokeDoublePass(ctx, primary, 4.2 * sc, 0.42, secondary, 2.0 * sc, 0.72);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9 * sc;
    ctx.globalAlpha = 0.85;
    ctx.stroke();

    if (tier >= 4 && i % 3 === 0 && branchPts.length >= 3) {
      const [sx0, sy0] = branchPts[Math.floor(branchPts.length * 0.5)];
      const subLen = 22 * sc;
      const subPts = drawJaggedPoints(
        sx0,
        sy0,
        sx0 + dir * subLen * 0.55,
        sy0 + side * subLen * 0.95,
        3,
        5 * sc,
        211 + i,
        snapPhase
      );
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 1;
      tracePath(ctx, subPts);
      strokeDoublePass(ctx, primary, 3.0 * sc, 0.42, secondary, 1.5 * sc, 0.72);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8 * sc;
      ctx.globalAlpha = 0.82;
      ctx.stroke();
    }
  }

  // 3 / 4 / 5 pulsing perpendicular plasma rings spaced along the beam (f = 0.15..1.0)
  const ringCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  const pulse = 1 + 0.18 * Math.sin(nowSec * 28);
  for (let rIdx = 0; rIdx < ringCount; rIdx++) {
    const f = 0.15 + (rIdx / Math.max(1, ringCount - 1)) * 0.85;
    const rxCenter = effect.startX + (x - effect.startX) * f;
    const ryCenter = effect.startY + (y - effect.startY) * f;
    const rSize = (15 + f * 16 + tier * 2) * sc * (rIdx % 2 === 0 ? pulse : 2 - pulse * 0.85);
    ctx.save();
    ctx.translate(rxCenter, ryCenter);
    ctx.rotate(boltAngle);
    ctx.beginPath();
    ctx.ellipse(0, 0, rSize * 0.34, rSize, 0, 0, TAU);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 1;
    strokeDoublePass(ctx, primary, 3.4 * sc, 0.44, secondary, 1.6 * sc, 0.72);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9 * sc;
    ctx.globalAlpha = 0.82;
    ctx.stroke();
    ctx.restore();
  }

  // Sharp electric lightning spearhead at (x, y): tinted spikes & outer star in 'screen', crisp white core in 'lighter'
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.76;
  ctx.fillStyle = primary;
  drawSpeedSpikes(ctx, x, y, 8 * sc, (34 + tier * 6) * sc, 10, boltAngle, (5.2 + tier * 0.8) * sc);
  ctx.fill();

  ctx.globalAlpha = 0.82;
  ctx.fillStyle = secondary;
  drawSpeedSpikes(ctx, x, y, 8 * sc, (26 + tier * 4.5) * sc, 10, boltAngle, (2.6 + tier * 0.4) * sc);
  ctx.fill();

  const starSize = (18 + tier * 4) * sc;
  ctx.globalAlpha = 0.84;
  ctx.fillStyle = secondary;
  drawFourPointStar(ctx, x, y, starSize * 1.45, starSize * 0.85, boltAngle);
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = accent;
  drawFourPointStar(ctx, x, y, starSize * 1.08, starSize * 0.56, boltAngle);
  ctx.fill();

  ctx.globalAlpha = 0.96;
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, x, y, starSize * 0.88, starSize * 0.38, boltAngle);
  ctx.fill();
  ctx.restore();
};

/** Huge sweeping anime beast slash with dark-to-bright 3-stop crescents & Tier 4 5-blade X-rend. */
export const renderClawSlash: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1: Tinted bloom behind slash cluster
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, (54 + tier * 10) * sc, hexToRgba(secondary, 0.44), hexToRgba(primary, 0.35));

  const drawRazorCrescent = (
    cx: number,
    cy: number,
    radius: number,
    startA: number,
    endA: number,
    thickness: number,
    skew: number,
    rot: number,
    midColor: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // 'source-over' 3-stop gradient crescent fill + crisp dark/primary contrast edge
    const grad = ctx.createLinearGradient(0, -radius, radius, radius);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, accent);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = grad;
    drawTaperedCrescent(ctx, 0, 0, radius, startA, endA, thickness, skew);
    ctx.fill();

    // Trailing concave edge contrast stroke so slashes pop sharply
    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.8 * sc;
    ctx.stroke();

    // 'lighter' crisp white razor leading-edge double-pass + 2 trailing speed-smear arc hairlines
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, startA, endA);
    strokeDoublePass(ctx, midColor, 4.2 * sc, 0.62, '#ffffff', 2.0 * sc, 0.98);

    ctx.lineCap = 'round';
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 1.3 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, radius - thickness * 1.05, startA + 0.14, endA - 0.14);
    ctx.stroke();

    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.arc(0, 0, radius - thickness * 1.48, startA + 0.26, endA - 0.26);
    ctx.stroke();

    ctx.restore();
  };

  if (tier >= 4) {
    // Tier 4: Massive 5-blade crossed X-rend (3 primary 74*sc at -0.34 rad + 2 counter-raking 68*sc at +0.50 rad)
    const primaryOffsets = [-21, 0, 21];
    primaryOffsets.forEach((oy, idx) => {
      drawRazorCrescent(
        (idx === 1 ? 8 : -4) * sc,
        oy * sc,
        74 * sc,
        -0.98,
        0.98,
        19.5 * sc,
        0.24,
        -0.34,
        idx % 2 === 0 ? secondary : accent
      );
    });

    const counterOffsets = [-13, 13];
    counterOffsets.forEach((oy, idx) => {
      drawRazorCrescent(
        6 * sc,
        oy * sc,
        68 * sc,
        -0.92,
        0.92,
        17.5 * sc,
        -0.22,
        0.5,
        idx === 0 ? accent : secondary
      );
    });

    // Tilted X-center tearing shockwave ring
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(10 * sc, 0);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 44 * sc, 24 * sc, 0, 0, TAU);
    strokeDoublePass(ctx, primary, 4.4 * sc, 0.68, '#ffffff', 1.8 * sc, 0.95);
    ctx.restore();
  } else {
    // Tier 2 & Tier 3: 3 huge staggered parallel crescents
    const radius = (tier === 3 ? 62 : 52) * sc;
    const thickness = (tier === 3 ? 16.5 : 13) * sc;
    const spacing = (tier === 3 ? 22 : 19) * sc;

    for (let i = 0; i < 3; i++) {
      const oy = (i - 1) * spacing;
      const ox = (1 - Math.abs(i - 1)) * 10 * sc;
      drawRazorCrescent(
        ox,
        oy,
        radius,
        -0.95,
        0.95,
        thickness,
        0.22,
        -0.26,
        i % 2 === 0 ? secondary : accent
      );
    }
  }

  // Flying diamond slash shards & radial shock-sparks (8 / 12 / 18)
  ctx.globalCompositeOperation = 'lighter';
  const shardCount = tier >= 4 ? 18 : tier === 3 ? 12 : 8;
  ctx.lineCap = 'round';
  for (let i = 0; i < shardCount; i++) {
    const a = (i / shardCount) * TAU + nowSec * 5.2;
    const dist = (28 + (i % 3) * 16) * sc;
    const sx = Math.cos(a) * dist;
    const sy = Math.sin(a) * dist * 0.85;
    if (i % 2 === 0) {
      // Flying diamond slash shard
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : secondary;
      const sl = (7 + (i % 3) * 3) * sc;
      const sw = 2.6 * sc;
      ctx.beginPath();
      ctx.moveTo(sl, 0);
      ctx.lineTo(0, -sw);
      ctx.lineTo(-sl * 0.7, 0);
      ctx.lineTo(0, sw);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = i % 3 === 1 ? '#ffffff' : accent;
      ctx.lineWidth = 2.0 * sc;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * 12 * sc, sy + Math.sin(a) * 12 * sc);
      ctx.stroke();
    }
  }

  // Huge crossed white flash star at Tier 4 X-rend center
  if (tier >= 4) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, 10 * sc, 0, 34 * sc, 11 * sc, 0.12);
    ctx.fill();
    drawFourPointStar(ctx, 10 * sc, 0, 11 * sc, 34 * sc, 0.12);
    ctx.fill();
  }

  ctx.restore();
};
