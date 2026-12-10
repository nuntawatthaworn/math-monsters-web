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

/** 1. renderBubbleStream (bubble_stream — Iridescent Glossy Bubble Cascade) */
export const renderBubbleStream: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const bs = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.35 : 1.18);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Twin silky undulating translucent hydro-ribbons weaving backward + soft radial bloom
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 16 * bs, 0, 52 * bs, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.22));

  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const bx = (24 - f * 134) * bs;
      const by = sgn * Math.sin(f * Math.PI * 3 + nowSec * 12) * 22 * bs;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    }
    strokeDoublePass(ctx, secondary, 3.2 * bs, 0.45, primary, 1.4 * bs, 0.75);
  }

  // Pass 2 ('source-over'): 7 / 10 / 15 varied-size glossy translucent soap/pearl bubbles surging organically
  ctx.globalCompositeOperation = 'source-over';
  const bubbleCount = tier >= 4 ? 15 : tier === 3 ? 10 : 7;

  const drawBubble = (bx: number, by: number, r: number) => {
    ctx.save();
    ctx.translate(bx, by);

    const bGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
    bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    bGrad.addColorStop(0.62, hexToRgba(secondary, 0.42));
    bGrad.addColorStop(0.88, hexToRgba(primary, 0.85));
    bGrad.addColorStop(1, hexToRgba(accent, 0.95));

    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = hexToRgba('#ffffff', 0.65);
    ctx.lineWidth = 1.5 * bs;
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(accent, 0.7);
    ctx.lineWidth = 2.0 * bs;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0.2, 1.4);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.32, r * 0.28, r * 0.12, -0.65, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.55, -r * 0.05, Math.max(1.5, r * 0.1), 0, TAU);
    ctx.fill();

    ctx.restore();
  };

  drawBubble(22 * bs, 0, 30 * bs);

  for (let i = 1; i < bubbleCount; i++) {
    const f = i / bubbleCount;
    const bx = (12 - f * 108) * bs + Math.sin(i * 4.7) * 12 * bs;
    const by = Math.cos(i * 3.1 + nowSec * 6) * 44 * bs;
    const br = (8 + (i % 4) * 3.8) * bs;
    drawBubble(bx, by, br);
  }

  // Pass 3 ('screen'): At Tier 3-4, 2-3 expanding burst-foam rings
  if (tier >= 3) {
    ctx.globalCompositeOperation = 'screen';
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const phase = (nowSec * 4 + rIdx * 0.5) % 1;
      ctx.globalAlpha = (1 - phase) * 0.7;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 2.0 * bs;
      ctx.beginPath();
      ctx.arc(22 * bs, 0, (32 + phase * 28) * bs, 0, TAU);
      ctx.stroke();
    }
  }

  // Pass 4 ('lighter'): 4 / 6 / 9 sparkling #ffffff 4-point star-glints
  ctx.globalCompositeOperation = 'lighter';
  const glintCount = tier >= 4 ? 9 : tier === 3 ? 6 : 4;
  for (let g = 0; g < glintCount; g++) {
    const gx = (18 - (g / glintCount) * 90) * bs + Math.sin(g * 5.5) * 16 * bs;
    const gy = (g % 2 === 0 ? 1 : -1) * (14 + (g * 7)) * bs;
    const starR = (6 + (g % 3) * 2.5) * bs;
    ctx.fillStyle = g % 2 === 0 ? '#ffffff' : accent;
    drawFourPointStar(ctx, gx, gy, starR, starR, nowSec * 10 + g);
    ctx.fill();
  }

  ctx.restore();
};

/** 2. renderThornVines (thorn_vines — Ferocious Whipping Thorny Vine Bundle) */
export const renderThornVines: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const vs = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Wide tinted aura sheath + swirling dark/elemental spore motes
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 14 * vs, 0, 48 * vs, hexToRgba(primary, 0.36), hexToRgba(secondary, 0.18));

  const sporeCount = tier >= 4 ? 16 : tier === 3 ? 12 : 8;
  for (let s = 0; s < sporeCount; s++) {
    const sx = (-100 + s * 10) * vs + Math.sin(nowSec * 14 + s) * 8 * vs;
    const sy = (s % 2 === 0 ? 1 : -1) * (12 + (s * 4)) * vs;
    ctx.fillStyle = s % 3 === 0 ? accent : secondary;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(sx, sy, (2 + (s % 2)) * vs, 0, TAU);
    ctx.fill();
  }

  // Pass 2 ('source-over'): 3 / 4 / 5 thick intertwined sinusoidal thorny vines
  ctx.globalCompositeOperation = 'source-over';
  const vineCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;

  for (let v = 0; v < vineCount; v++) {
    const vPhase = v * 1.25;
    const vSpread = (v - (vineCount - 1) / 2) * 14 * vs;

    const points: [number, number][] = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const px = (-120 + f * 166) * vs;
      const py = vSpread + Math.sin(f * Math.PI * 3.5 + vPhase + nowSec * 10) * (18 * vs * (1 - f * 0.4));
      points.push([px, py]);
    }

    ctx.strokeStyle = primary;
    ctx.lineWidth = (10 - v * 1.2) * vs;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePath(ctx, points);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3.2 * vs;
    tracePath(ctx, points);
    ctx.stroke();

    for (let t = 1; t < steps - 1; t += 2) {
      const [tx, ty] = points[t];
      const side = (t + v) % 2 === 0 ? 1 : -1;
      ctx.fillStyle = accent;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 1.2 * vs;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 4 * vs, ty + side * 12 * vs);
      ctx.lineTo(tx + 9 * vs, ty + side * 3 * vs);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  if (tier >= 4) {
    ctx.fillStyle = accent;
    for (let l = 0; l < 6; l++) {
      const la = (l / 6) * TAU + nowSec * 8;
      const lx = 38 * vs + Math.cos(la) * 16 * vs;
      const ly = Math.sin(la) * 16 * vs;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(la);
      ctx.beginPath();
      ctx.moveTo(-8 * vs, 0);
      ctx.lineTo(0, -4 * vs);
      ctx.lineTo(10 * vs, 0);
      ctx.lineTo(0, 4 * vs);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Pass 4 ('lighter'): Crisp glowing inner energy-vein highlight + 4-6 sharp white thorn-tip glints
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5 * vs;
  for (let v = 0; v < vineCount; v++) {
    const vSpread = (v - (vineCount - 1) / 2) * 14 * vs;
    ctx.beginPath();
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const px = (-120 + f * 166) * vs;
      const py = vSpread + Math.sin(f * Math.PI * 3.5 + v * 1.25 + nowSec * 10) * (18 * vs * (1 - f * 0.4));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
};

/** 3. renderPetalStorm (petal_storm — Swirling Floral Cyclone & Luminous Mandala) */
export const renderPetalStorm: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ps = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);
  const spin = nowSec * 7 * dir;

  ctx.save();
  ctx.translate(x, y);

  // Pass 1 ('screen'): Soft radiant bloom + twin sweeping circular/spiral wind-cyclone arcs
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 62 * ps, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.24));

  for (let a = 0; a < 2; a++) {
    const radius = (48 + a * 20) * ps;
    const arcRot = nowSec * 9 * dir + (a * Math.PI);
    ctx.strokeStyle = hexToRgba(secondary, 0.65);
    ctx.lineWidth = 3.5 * ps;
    ctx.beginPath();
    ctx.arc(0, 0, radius, arcRot, arcRot + 3.2);
    ctx.stroke();
  }

  // Pass 2 ('source-over'): Huge rotating double-layered luminous flower mandala
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.rotate(spin);

  const outerPetals = tier >= 4 ? 12 : tier === 3 ? 8 : 6;
  for (let i = 0; i < outerPetals; i++) {
    const ang = (i / outerPetals) * TAU;
    ctx.save();
    ctx.rotate(ang);

    const pGrad = ctx.createLinearGradient(0, 0, 46 * ps, 0);
    pGrad.addColorStop(0, primary);
    pGrad.addColorStop(0.6, secondary);
    pGrad.addColorStop(1, accent);

    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(12 * ps, -10 * ps, 36 * ps, -8 * ps, 46 * ps, 0);
    ctx.bezierCurveTo(36 * ps, 8 * ps, 12 * ps, 10 * ps, 0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2 * ps;
    ctx.stroke();
    ctx.restore();
  }

  if (tier >= 3) {
    ctx.rotate(-spin * 1.5);
    const innerPetals = tier >= 4 ? 8 : 6;
    for (let i = 0; i < innerPetals; i++) {
      const ang = (i / innerPetals) * TAU;
      ctx.save();
      ctx.rotate(ang);
      const ipGrad = ctx.createLinearGradient(0, 0, 28 * ps, 0);
      ipGrad.addColorStop(0, secondary);
      ipGrad.addColorStop(1, '#fffaf0');

      ctx.fillStyle = ipGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(8 * ps, -7 * ps, 22 * ps, -6 * ps, 28 * ps, 0);
      ctx.bezierCurveTo(22 * ps, 6 * ps, 8 * ps, 7 * ps, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  radialBloom(ctx, 0, 0, 16 * ps, '#ffffff', hexToRgba(accent, 0.8));
  ctx.fillStyle = '#ffffff';
  for (let st = 0; st < 8; st++) {
    const sta = (st / 8) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(sta) * 8 * ps, Math.sin(sta) * 8 * ps, 2 * ps, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Pass 3 ('source-over'): Wide swirling cyclone of tumbling detached petals
  const petalCount = tier >= 4 ? 18 : tier === 3 ? 12 : 8;
  for (let p = 0; p < petalCount; p++) {
    const pf = (nowSec * 1.5 + p / petalCount) % 1;
    const pa = pf * TAU * 2 + p * 1.1;
    const prx = (52 + (p % 3) * 14) * ps;
    const pry = (44 + (p % 2) * 12) * ps;
    const px = Math.cos(pa) * prx;
    const py = Math.sin(pa) * pry;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(pa * 1.5);
    ctx.fillStyle = p % 2 === 0 ? secondary : accent;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 * ps, 5 * ps, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Pass 4 ('lighter'): Sparkling pollen dust + #ffffff 4-point star-glints + central mandala flash
  ctx.globalCompositeOperation = 'lighter';
  const glintCount = tier >= 4 ? 10 : tier === 3 ? 7 : 5;
  for (let g = 0; g < glintCount; g++) {
    const ga = nowSec * 5 + (g / glintCount) * TAU;
    const gr = (30 + (g % 4) * 12) * ps;
    const gx = Math.cos(ga) * gr;
    const gy = Math.sin(ga) * gr * 0.8;
    const starR = (5 + (g % 2) * 2.5) * ps;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, gx, gy, starR, starR, ga);
    ctx.fill();
  }

  drawFourPointStar(ctx, 0, 0, 22 * ps, 22 * ps, spin);
  ctx.fill();

  ctx.restore();
};

/** 4. renderTeaSplash (tea_splash — Artisan Golden-Amber Tea Wave, Veined Leaves & Fragrant Steam) */
export const renderTeaSplash: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ts = sc * (tier >= 4 ? 1.52 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Warm golden liquid aura bloom
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 6 * ts, 0, 56 * ts, hexToRgba(primary, 0.44), hexToRgba(accent, 0.22));

  // Pass 2 ('source-over'): Rich golden-amber Hokusai wave with hooked crashing crest + white foam lip
  ctx.globalCompositeOperation = 'source-over';
  const teaGrad = ctx.createLinearGradient(-64 * ts, -46 * ts, 54 * ts, 42 * ts);
  teaGrad.addColorStop(0, hexToRgba(primary, 0.95));
  teaGrad.addColorStop(0.5, '#d97706');
  teaGrad.addColorStop(1, '#fbbf24');

  ctx.fillStyle = teaGrad;
  ctx.beginPath();
  ctx.moveTo(-64 * ts, 28 * ts);
  ctx.bezierCurveTo(-30 * ts, 42 * ts, 10 * ts, 20 * ts, 54 * ts, -16 * ts);

  ctx.quadraticCurveTo(66 * ts, -32 * ts, 46 * ts, -40 * ts);
  ctx.quadraticCurveTo(22 * ts, -48 * ts, -10 * ts, -18 * ts);
  ctx.bezierCurveTo(-34 * ts, 2 * ts, -48 * ts, 12 * ts, -64 * ts, 28 * ts);
  ctx.closePath();
  ctx.fill();

  if (tier >= 3) {
    ctx.fillStyle = hexToRgba('#fbbf24', 0.85);
    ctx.beginPath();
    ctx.moveTo(-42 * ts, 18 * ts);
    ctx.bezierCurveTo(-20 * ts, 32 * ts, 14 * ts, 10 * ts, 44 * ts, -6 * ts);
    ctx.quadraticCurveTo(54 * ts, -16 * ts, 36 * ts, -22 * ts);
    ctx.quadraticCurveTo(12 * ts, -28 * ts, -14 * ts, -6 * ts);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp white foam lip along the very tip edge (+54*ts, -16*ts)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4 * ts;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(34 * ts, -24 * ts);
  ctx.quadraticCurveTo(50 * ts, -38 * ts, 56 * ts, -16 * ts);
  ctx.stroke();

  // Pass 3 ('screen'): 4-6 rising S-curve steam wisps with vertical linear gradient (warm tea aroma)
  ctx.globalCompositeOperation = 'screen';
  const steamCount = tier >= 4 ? 6 : 4;
  for (let s = 0; s < steamCount; s++) {
    const sx = (-26 + s * 12) * ts;
    const sPhase = nowSec * 7 + s * 1.8;

    const steamGrad = ctx.createLinearGradient(0, -10 * ts, 0, -78 * ts);
    steamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    steamGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.22)');
    steamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.strokeStyle = steamGrad;
    ctx.lineWidth = (4.5 - s * 0.3) * ts;
    ctx.beginPath();
    ctx.moveTo(sx, -10 * ts);
    ctx.bezierCurveTo(
      sx + Math.sin(sPhase) * 14 * ts,
      -36 * ts,
      sx - Math.sin(sPhase * 1.2) * 14 * ts,
      -58 * ts,
      sx + Math.sin(sPhase * 0.8) * 8 * ts,
      -78 * ts
    );
    ctx.stroke();
  }

  // Pass 4 ('source-over' + 'lighter'): Floating green tea leaves + organically scattered amber droplets & 4-point glints
  ctx.globalCompositeOperation = 'source-over';
  const leafCount = tier >= 4 ? 9 : tier === 3 ? 6 : 4;
  for (let l = 0; l < leafCount; l++) {
    const lx = (-40 + (l * 13)) * ts;
    const ly = (l % 2 === 0 ? -1 : 1) * (14 + (l * 5)) * ts;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(l * 0.7 + nowSec * 4);

    const leafGrad = ctx.createLinearGradient(-10 * ts, 0, 10 * ts, 0);
    leafGrad.addColorStop(0, secondary);
    leafGrad.addColorStop(1, '#86efac');

    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 * ts, 5 * ts, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.0 * ts;
    ctx.beginPath();
    ctx.moveTo(-9 * ts, 0);
    ctx.lineTo(9 * ts, 0);
    ctx.stroke();

    ctx.restore();
  }

  ctx.globalCompositeOperation = 'lighter';
  const dropCount = tier >= 4 ? 14 : 8;
  for (let d = 0; d < dropCount; d++) {
    const ang = (d / dropCount) * TAU + Math.sin(d * 2.7) * 2;
    const dist = (22 + (d % 3) * 12) * ts;
    const dx = 42 * ts + Math.cos(ang) * dist;
    const dy = -20 * ts + Math.sin(ang) * dist * 0.8;

    ctx.fillStyle = d % 2 === 0 ? accent : '#ffffff';
    drawFourPointStar(ctx, dx, dy, 5 * ts, 5 * ts, d);
    ctx.fill();
  }

  ctx.restore();
};

/** 5. renderHoneyHex (honey_hex — Royal Golden Honeycomb Hex-Shield & Molten Honey) */
export const renderHoneyHex: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const hs = sc * (tier >= 4 ? 1.5 : tier === 3 ? 1.34 : 1.18);
  const cellR = 16 * hs;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  const traceHex = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU - Math.PI / 6;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Pass 1 ('screen'): Warm royal golden-amber halo + giant pulsing outer hexagonal energy barrier frame at Tier 4
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 68 * hs, hexToRgba(secondary, 0.44), hexToRgba(primary, 0.26));

  if (tier >= 4) {
    ctx.save();
    ctx.rotate(nowSec * 3);
    traceHex(0, 0, 62 * hs);
    strokeDoublePass(ctx, primary, 4.0 * hs, 0.65, '#ffffff', 1.8 * hs, 0.95);
    ctx.restore();
  }

  // Pass 2 ('source-over'): Crisp beveled honeycomb cluster
  ctx.globalCompositeOperation = 'source-over';
  const getHexCoords = (count: number): [number, number][] => {
    if (count === 3) return [[0, 0], [-1.5 * cellR, -cellR * 0.9], [1.5 * cellR, cellR * 0.9]];
    if (count === 7) {
      const coords: [number, number][] = [[0, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        coords.push([Math.cos(a) * cellR * 1.75, Math.sin(a) * cellR * 1.5]);
      }
      return coords;
    }
    const coords: [number, number][] = [[0, 0]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      coords.push([Math.cos(a) * cellR * 1.75, Math.sin(a) * cellR * 1.5]);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      coords.push([Math.cos(a) * cellR * 3.2, Math.sin(a) * cellR * 2.8]);
    }
    return coords;
  };

  const hexCoords = getHexCoords(tier >= 4 ? 12 : tier === 3 ? 7 : 3);

  for (const [cx, cy] of hexCoords) {
    const hGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, cellR);
    hGrad.addColorStop(0, secondary);
    hGrad.addColorStop(0.75, primary);
    hGrad.addColorStop(1, accent);

    ctx.fillStyle = hGrad;
    traceHex(cx, cy, cellR);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.0 * hs;
    traceHex(cx, cy, cellR * 0.78);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - cellR * 0.3, cy - cellR * 0.3, cellR * 0.35, cellR * 0.15, -0.6, 0, TAU);
    ctx.fill();
  }

  const dripCount = tier >= 4 ? 7 : tier === 3 ? 5 : 3;
  for (let d = 0; d < dripCount; d++) {
    const [cx, cy] = hexCoords[d % hexCoords.length];
    const dripY = cy + cellR * (0.8 + (d % 3) * 0.35);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, dripY, 4.5 * hs, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 3 * hs, cy + cellR * 0.6);
    ctx.quadraticCurveTo(cx - 4 * hs, dripY, cx, dripY + 5 * hs);
    ctx.quadraticCurveTo(cx + 4 * hs, dripY, cx + 3 * hs, cy + cellR * 0.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 1.5 * hs, dripY - 1 * hs, 1.5 * hs, 0, TAU);
    ctx.fill();
  }

  // Pass 3 ('screen'): Shimmering golden pollen aura rings & drifting glowing pollen specks
  ctx.globalCompositeOperation = 'screen';
  const speckCount = tier >= 4 ? 22 : tier === 3 ? 15 : 10;
  for (let s = 0; s < speckCount; s++) {
    const sa = (s / speckCount) * TAU + nowSec * 4;
    const sr = (24 + (s % 4) * 12) * hs;
    ctx.fillStyle = s % 2 === 0 ? accent : '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr * 0.8, (2 + (s % 3)) * hs, 0, TAU);
    ctx.fill();
  }

  // Pass 4 ('lighter'): Crisp #ffffff beveled highlight glints on leading hex edges + sparkling glints
  ctx.globalCompositeOperation = 'lighter';
  for (const [cx, cy] of hexCoords) {
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, cx - cellR * 0.4, cy - cellR * 0.4, 6 * hs, 6 * hs, 0);
    ctx.fill();
  }

  const glintCount = tier >= 4 ? 8 : tier === 3 ? 6 : 4;
  for (let g = 0; g < glintCount; g++) {
    const ga = nowSec * 6 + (g / glintCount) * TAU;
    const gr = (36 + (g % 2) * 16) * hs;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, Math.cos(ga) * gr, Math.sin(ga) * gr * 0.8, 8 * hs, 8 * hs, ga);
    ctx.fill();
  }

  ctx.restore();
};
