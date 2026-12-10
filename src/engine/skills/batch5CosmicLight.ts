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

/** 1. renderLunarCrescent (lunar_crescent — Gleaming Silver-Gold Moon Blade & Lunar Halo) */
export const renderLunarCrescent: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ls = sc * (tier >= 4 ? 1.56 : tier === 3 ? 1.38 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Ethereal silver-gold/moonlight halo + celestial lunar halo circle at Tier 3-4
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 68 * ls, hexToRgba(primary, 0.44), hexToRgba(secondary, 0.22));

  if (tier >= 3) {
    ctx.strokeStyle = hexToRgba(secondary, 0.65);
    ctx.lineWidth = 2.0 * ls;
    ctx.setLineDash([12 * ls, 7 * ls]);
    ctx.beginPath();
    ctx.arc(0, 0, 52 * ls, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Pass 2 ('source-over'): Giant sweeping razor crescent moon blade + Tier 4 larger ghost-crescent wave
  ctx.globalCompositeOperation = 'source-over';
  if (tier >= 4) {
    ctx.globalAlpha = 0.5;
    ctx.globalCompositeOperation = 'screen';
    const ghostGrad = ctx.createLinearGradient(0, -66 * ls, 0, 66 * ls);
    ghostGrad.addColorStop(0, primary);
    ghostGrad.addColorStop(0.5, secondary);
    ghostGrad.addColorStop(1, accent);
    ctx.fillStyle = ghostGrad;
    drawTaperedCrescent(ctx, 4 * ls, 0, 66 * ls, -1.32, 1.32, 26 * ls, 0.2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const moonGrad = ctx.createLinearGradient(0, -52 * ls, 0, 52 * ls);
  moonGrad.addColorStop(0, primary);
  moonGrad.addColorStop(0.5, secondary);
  moonGrad.addColorStop(1, '#fffbeb');

  ctx.fillStyle = moonGrad;
  drawTaperedCrescent(ctx, -4 * ls, 0, 52 * ls, -1.32, 1.32, 22 * ls, 0.2);
  ctx.fill();

  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.0 * ls;
  ctx.stroke();

  // Pass 3 ('screen'): Flowing silver moonlight ribbon arcs sweeping off tips
  ctx.globalCompositeOperation = 'screen';
  for (const sgn of [-1, 1]) {
    ctx.strokeStyle = hexToRgba(secondary, 0.7);
    ctx.lineWidth = 2.5 * ls;
    ctx.beginPath();
    ctx.arc(0, sgn * 40 * ls, 24 * ls, sgn * 0.2, sgn * 1.5);
    ctx.stroke();
  }

  // Pass 4 ('lighter'): Blinding crisp #ffffff razor leading edge + 6 / 9 / 12 twinkling star-glints
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(-4 * ls, 0, 52 * ls, -1.32, 1.32);
  strokeDoublePass(ctx, secondary, 3.5 * ls, 0.65, '#ffffff', 1.8 * ls, 0.95);

  const glintCount = tier >= 4 ? 12 : tier === 3 ? 9 : 6;
  for (let g = 0; g < glintCount; g++) {
    const ga = (g / glintCount) * TAU + nowSec * 4;
    const gr = (36 + (g % 3) * 14) * ls;
    const gx = Math.cos(ga) * gr;
    const gy = Math.sin(ga) * gr * 0.8;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, gx, gy, 6 * ls, 6 * ls, ga);
    ctx.fill();
  }

  ctx.restore();
};

/** 2. renderCosmicOrbit (cosmic_orbit — Shooting Star-Fox Meteors, Constellation & 3D Orbital Rings) */
export const renderCosmicOrbit: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const cs = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.38 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Deep nebula cosmic bloom + glowing constellation line-web
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 72 * cs, hexToRgba(secondary, 0.45), hexToRgba(primary, 0.26));

  const nodes: [number, number][] = [
    [-95 * cs, -22 * cs],
    [-72 * cs, 28 * cs],
    [-46 * cs, -18 * cs],
    [-24 * cs, 22 * cs],
    [-10 * cs, -12 * cs],
    [0, 0],
  ];
  ctx.strokeStyle = hexToRgba(secondary, 0.65);
  ctx.lineWidth = 1.4 * cs;
  ctx.beginPath();
  ctx.moveTo(nodes[0][0], nodes[0][1]);
  for (let i = 1; i < nodes.length; i++) ctx.lineTo(nodes[i][0], nodes[i][1]);
  ctx.stroke();

  for (const [nx, ny] of nodes) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(nx, ny, 3 * cs, 0, TAU);
    ctx.fill();
  }

  // Pass 2 ('screen'): 2 / 3 / 4 tilted 3D gyroscopic orbital rings with orbiting star beads
  const ringCount = tier >= 4 ? 4 : tier === 3 ? 3 : 2;
  for (let r = 0; r < ringCount; r++) {
    const rx = (44 + r * 12) * cs;
    const ry = (14 + r * 4) * cs;
    const tilt = 0.35 + r * 0.2;

    ctx.save();
    ctx.rotate(tilt);
    ctx.strokeStyle = hexToRgba(secondary, 0.7);
    ctx.lineWidth = 2.2 * cs;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.stroke();

    // Orbiting bead
    const beadAng = nowSec * (6 + r * 2);
    const bx = Math.cos(beadAng) * rx;
    const by = Math.sin(beadAng) * ry;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 4 * cs, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  // Pass 3 ('source-over'): Radiant spinning celestial star core
  ctx.globalCompositeOperation = 'source-over';
  const coreR = 28 * cs;
  const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.4, secondary);
  coreGrad.addColorStop(1, primary);

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.0 * cs;
  ctx.stroke();

  // Pass 4 ('lighter'): Crisp #ffffff central lens-flare cross-star + shooting micro-stars & stardust
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 0, 0, 34 * cs, 12 * cs, nowSec * 4);
  ctx.fill();

  const starCount = tier >= 4 ? 16 : tier === 3 ? 12 : 8;
  for (let s = 0; s < starCount; s++) {
    const sa = (s / starCount) * TAU + nowSec * 5;
    const sr = (32 + (s % 4) * 12) * cs;
    ctx.fillStyle = s % 2 === 0 ? accent : '#ffffff';
    drawFourPointStar(ctx, Math.cos(sa) * sr, Math.sin(sa) * sr * 0.8, 5 * cs, 5 * cs, sa);
    ctx.fill();
  }

  ctx.restore();
};

/** 3. renderPrismLaser (prism_laser — Refracted Crystal Prism & Rainbow Spectral Beam) */
export const renderPrismLaser: SkillRenderer = ({ ctx, effect, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ps = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);
  const startX = effect.startX;
  const startY = effect.startY;

  ctx.save();

  // Pass 1 ('screen'): Wide refracted spectral prism beam connecting (startX, startY) to (x, y)
  ctx.globalCompositeOperation = 'screen';
  const bandColors = tier >= 4
    ? ['#f472b6', '#fb923c', '#fde047', '#34d399', '#38bdf8', '#a78bfa', primary]
    : ['#fde047', '#34d399', '#38bdf8', primary];

  bandColors.forEach((col, idx) => {
    const offset = (idx - (bandColors.length - 1) / 2) * 5 * ps;
    ctx.strokeStyle = hexToRgba(col, 0.62);
    ctx.lineWidth = (4.5 - idx * 0.3) * ps;
    ctx.beginPath();
    ctx.moveTo(startX, startY + offset);
    ctx.lineTo(x, y + offset);
    ctx.stroke();
  });

  // White laser core line down center
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2 * ps;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(x, y);
  ctx.stroke();

  // Pass 2 ('source-over'): Giant spinning faceted diamond/gem crystal prism at (x, y)
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(nowSec * 8) * 0.25);
  const prisR = 36 * ps;

  // Multi-facet crystal polygon shading
  const facets = [
    { col: '#38bdf8', pts: [[0, -prisR], [prisR * 0.7, -prisR * 0.2], [0, prisR * 0.4]] },
    { col: '#f472b6', pts: [[prisR * 0.7, -prisR * 0.2], [prisR, prisR * 0.5], [0, prisR * 0.4]] },
    { col: '#fde047', pts: [[prisR, prisR * 0.5], [-prisR, prisR * 0.5], [0, prisR * 0.4]] },
    { col: '#a78bfa', pts: [[-prisR, prisR * 0.5], [-prisR * 0.7, -prisR * 0.2], [0, prisR * 0.4]] },
    { col: '#ffffff', pts: [[0, -prisR], [-prisR * 0.7, -prisR * 0.2], [0, prisR * 0.4]] },
  ];

  for (const fac of facets) {
    ctx.fillStyle = fac.col;
    ctx.beginPath();
    ctx.moveTo(fac.pts[0][0], fac.pts[0][1]);
    ctx.lineTo(fac.pts[1][0], fac.pts[1][1]);
    ctx.lineTo(fac.pts[2][0], fac.pts[2][1]);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2 * ps;
    ctx.stroke();
  }

  // Pass 3 ('screen'): At Tier 3-4, refractive halo rings & smaller orbiting floating crystal shards
  if (tier >= 3) {
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = hexToRgba(secondary, 0.65);
    ctx.lineWidth = 2.0 * ps;
    ctx.beginPath();
    ctx.ellipse(0, 0, prisR * 1.5, prisR * 0.8, 0.4, 0, TAU);
    ctx.stroke();

    const shardCount = tier >= 4 ? 6 : 4;
    for (let s = 0; s < shardCount; s++) {
      const sa = (s / shardCount) * TAU + nowSec * 6;
      const sx = Math.cos(sa) * prisR * 1.4;
      const sy = Math.sin(sa) * prisR * 1.4;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 * ps, 0, TAU);
      ctx.fill();
    }
  }

  // Pass 4 ('lighter'): Crisp #ffffff facet bevel edges + dazzling 4-point diamond glint at crystal apex
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 0, -prisR, 12 * ps, 12 * ps, 0);
  ctx.fill();

  ctx.restore();
  ctx.restore();
};

/** 4. renderClockworkSun (clockwork_sun — Ornate Golden Astrolabe, Clock Gears & Solar Halo) */
export const renderClockworkSun: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const cs = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Radiant golden solar corona bloom + 12 / 16 undulating golden solar flame rays
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 74 * cs, hexToRgba(secondary, 0.48), hexToRgba(primary, 0.28));

  const rayCount = tier >= 4 ? 16 : 12;
  for (let r = 0; r < rayCount; r++) {
    const ra = (r / rayCount) * TAU + nowSec * 3;
    const rLen = (52 + (r % 2) * 20) * cs;

    const rayGrad = ctx.createLinearGradient(0, 0, Math.cos(ra) * rLen, Math.sin(ra) * rLen);
    rayGrad.addColorStop(0, hexToRgba(secondary, 0.85));
    rayGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');

    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ra - 0.1) * rLen * 0.5, Math.sin(ra - 0.1) * rLen * 0.5);
    ctx.lineTo(Math.cos(ra) * rLen, Math.sin(ra) * rLen);
    ctx.lineTo(Math.cos(ra + 0.1) * rLen * 0.5, Math.sin(ra + 0.1) * rLen * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Pass 2 ('source-over'): Ornate golden astrolabe clockface
  ctx.globalCompositeOperation = 'source-over';
  const astR = 40 * cs;

  // Outer toothed golden gear rim
  ctx.save();
  ctx.rotate(nowSec * 4 * dir);
  const astGrad = ctx.createLinearGradient(-astR, -astR, astR, astR);
  astGrad.addColorStop(0, '#b45309');
  astGrad.addColorStop(0.5, '#facc15');
  astGrad.addColorStop(1, '#fef9c3');

  ctx.fillStyle = astGrad;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2 * cs;
  ctx.beginPath();
  const teeth = 12;
  const step = TAU / (teeth * 2);
  for (let i = 0; i < teeth * 2; i++) {
    const ang = i * step;
    const rad = i % 2 === 0 ? astR : astR * 0.82;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Inner clock face
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(0, 0, astR * 0.78, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5 * cs;
  for (let h = 0; h < 12; h++) {
    const ha = (h / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ha) * astR * 0.65, Math.sin(ha) * astR * 0.65);
    ctx.lineTo(Math.cos(ha) * astR * 0.75, Math.sin(ha) * astR * 0.75);
    ctx.stroke();
  }

  // Tier 4: Inner filigree brass gear ring
  if (tier >= 4) {
    ctx.save();
    ctx.rotate(-nowSec * 8);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.0 * cs;
    ctx.beginPath();
    ctx.arc(0, 0, astR * 0.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted clock hands
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.0 * cs;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(nowSec * 12) * astR * 0.55, Math.sin(nowSec * 12) * astR * 0.55);
  ctx.lineWidth = 2.0 * cs;
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(nowSec * 2.5) * astR * 0.35, Math.sin(nowSec * 2.5) * astR * 0.35);
  ctx.stroke();

  // Glowing sun-gem center pin
  radialBloom(ctx, 0, 0, 10 * cs, '#ffffff', secondary);
  ctx.restore();

  // Pass 3 ('screen'): At Tier 3-4, outer rotating golden sundial zodiac arc ring
  if (tier >= 3) {
    ctx.globalCompositeOperation = 'screen';
    ctx.save();
    ctx.rotate(-nowSec * 2);
    ctx.strokeStyle = hexToRgba(secondary, 0.75);
    ctx.lineWidth = 2.5 * cs;
    ctx.beginPath();
    ctx.arc(0, 0, 58 * cs, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Pass 4 ('lighter'): Crisp #ffffff solar glints + golden time-spark motes
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 0, 0, 14 * cs, 14 * cs, nowSec * 6);
  ctx.fill();

  const sparkCount = tier >= 4 ? 12 : 8;
  for (let s = 0; s < sparkCount; s++) {
    const sa = (s / sparkCount) * TAU + nowSec * 5;
    const sr = (44 + (s % 3) * 12) * cs;
    ctx.fillStyle = s % 2 === 0 ? accent : '#ffffff';
    drawFourPointStar(ctx, Math.cos(sa) * sr, Math.sin(sa) * sr * 0.8, 5 * cs, 5 * cs, sa);
    ctx.fill();
  }

  ctx.restore();
};

/** 5. renderMirageRibbon (mirage_ribbon — Flowing Festival Silk Ribbons, Sand Swirls & Mochi/Mirage Stars) */
export const renderMirageRibbon: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ms = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Dreamy shimmering desert/moonlight mirage bloom
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 62 * ms, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.24));

  // Pass 2 ('source-over'): 3 / 4 / 5 wide, silky flowing festival ribbons dancing backward
  ctx.globalCompositeOperation = 'source-over';
  const ribbonCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;

  for (let r = 0; r < ribbonCount; r++) {
    const rPhase = r * 1.1;
    const rSpread = (r - (ribbonCount - 1) / 2) * 16 * ms;

    const ribbonGrad = ctx.createLinearGradient(-125 * ms, 0, 34 * ms, 0);
    ribbonGrad.addColorStop(0, primary);
    ribbonGrad.addColorStop(0.5, secondary);
    ribbonGrad.addColorStop(1, accent);

    ctx.fillStyle = ribbonGrad;
    ctx.beginPath();
    const steps = 20;
    const upperPts: [number, number][] = [];
    const lowerPts: [number, number][] = [];

    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const rx = (34 - f * 159) * ms;
      const ry = rSpread + Math.sin(f * Math.PI * 3 + rPhase + nowSec * 10) * (22 * ms * (1 - f * 0.3));
      const halfW = (6 - f * 3) * ms;
      upperPts.push([rx, ry - halfW]);
      lowerPts.push([rx, ry + halfW]);
    }

    ctx.moveTo(upperPts[0][0], upperPts[0][1]);
    for (let i = 1; i <= steps; i++) ctx.lineTo(upperPts[i][0], upperPts[i][1]);
    for (let i = steps; i >= 0; i--) ctx.lineTo(lowerPts[i][0], lowerPts[i][1]);
    ctx.closePath();
    ctx.fill();

    // Thin golden hem edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2 * ms;
    ctx.stroke();
  }

  // Pass 3 ('screen'): At Tier 3-4, celestial festival halo ring orbiting spinning 5-point mochi star
  if (tier >= 3) {
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = hexToRgba(secondary, 0.7);
    ctx.lineWidth = 2.2 * ms;
    ctx.beginPath();
    ctx.arc(18 * ms, 0, 38 * ms, 0, TAU);
    ctx.stroke();

    ctx.save();
    ctx.translate(18 * ms, 0);
    ctx.rotate(nowSec * 6);
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * TAU - Math.PI / 2;
      const px = Math.cos(pa) * 24 * ms;
      const py = Math.sin(pa) * 24 * ms;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Pass 4 ('lighter'): Shimmering mirage stardust particles & twinkling #ffffff 4-point glints
  ctx.globalCompositeOperation = 'lighter';
  const sparkCount = tier >= 4 ? 16 : tier === 3 ? 12 : 8;
  for (let s = 0; s < sparkCount; s++) {
    const sx = (-100 + (s * 13)) * ms;
    const sy = (s % 2 === 0 ? -1 : 1) * ((s * 5) % 30) * ms;
    ctx.fillStyle = s % 2 === 0 ? '#ffffff' : accent;
    drawFourPointStar(ctx, sx, sy, 5 * ms, 5 * ms, nowSec * 8 + s);
    ctx.fill();
  }

  ctx.restore();
};
