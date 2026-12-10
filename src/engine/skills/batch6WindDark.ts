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

/** 1. renderMusicalWind (musical_wind — Harp-Wing Melody Staff, Musical Notes & Wind Ribbons) */
export const renderMusicalWind: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const ms = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Ethereal turquoise-pastel harmonic glow + 5 flowing golden-teal musical staff lines
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 62 * ms, hexToRgba(secondary, 0.42), hexToRgba(primary, 0.24));

  for (let s = -2; s <= 2; s++) {
    const sY = s * 9 * ms;
    ctx.beginPath();
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const sx = (44 - f * 169) * ms;
      const sy = sY + Math.sin(f * Math.PI * 3 + nowSec * 12 + s * 0.5) * 6 * ms;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    strokeDoublePass(ctx, secondary, 2.2 * ms, 0.5, primary, 1.0 * ms, 0.8);
  }

  // Pass 2 ('screen'): At Tier 3-4, luminous golden harp-arc crest + 2 spiraling harmonic soundwave rings
  if (tier >= 3) {
    ctx.strokeStyle = hexToRgba(accent, 0.75);
    ctx.lineWidth = 3.0 * ms;
    ctx.beginPath();
    ctx.arc(24 * ms, 0, 36 * ms, -1.2, 1.2);
    ctx.stroke();

    for (let r = 0; r < 2; r++) {
      const ringR = (28 + r * 16) * ms;
      const ringAng = nowSec * 8 + r * Math.PI;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, ringAng, ringAng + 2.5);
      strokeDoublePass(ctx, secondary, 2.5 * ms, 0.5, accent, 1.1 * ms, 0.8);
    }
  }

  // Pass 3 ('source-over'): 3 / 5 / 7 large, crisp sculpted glowing musical notes dancing along the staff
  ctx.globalCompositeOperation = 'source-over';
  const noteCount = tier >= 4 ? 7 : tier === 3 ? 5 : 3;
  for (let n = 0; n < noteCount; n++) {
    const nx = (34 - (n * 18)) * ms;
    const ny = ((n % 3) - 1) * 22 * ms + Math.sin(nowSec * 10 + n) * 8 * ms;

    ctx.save();
    ctx.translate(nx, ny);

    const noteGrad = ctx.createLinearGradient(-8 * ms, -12 * ms, 8 * ms, 12 * ms);
    noteGrad.addColorStop(0, accent);
    noteGrad.addColorStop(0.5, secondary);
    noteGrad.addColorStop(1, primary);

    ctx.fillStyle = noteGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4 * ms, 7 * ms, 5 * ms, -0.4, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.0 * ms;
    ctx.beginPath();
    ctx.moveTo(5 * ms, 6 * ms);
    ctx.lineTo(5 * ms, -16 * ms);
    ctx.stroke();

    ctx.restore();
  }

  // Pass 4 ('lighter'): Twinkling #ffffff chime 4-point star-glints & delicate sound-sparks
  ctx.globalCompositeOperation = 'lighter';
  const glintCount = tier >= 4 ? 10 : tier === 3 ? 7 : 4;
  for (let g = 0; g < glintCount; g++) {
    const gx = (28 - (g * 15)) * ms;
    const gy = (g % 2 === 0 ? -1 : 1) * (12 + (g * 6)) * ms;
    ctx.fillStyle = '#ffffff';
    drawFourPointStar(ctx, gx, gy, 5.5 * ms, 5.5 * ms, nowSec * 8 + g);
    ctx.fill();
  }

  ctx.restore();
};

/** 2. renderVenomStinger (venom_stinger — Armored Barbed Scorpion Stingers & Bubbling Acid Miasma) */
export const renderVenomStinger: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const vs = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Billowing toxic purple-green venom miasma cloud
  ctx.globalCompositeOperation = 'screen';
  for (let c = 0; c < 7; c++) {
    const cx = (24 - c * 20) * vs;
    const cy = (c % 2 === 0 ? -1 : 1) * ((c * 5) % 18) * vs;
    radialBloom(ctx, cx, cy, (32 + (c % 3) * 10) * vs, hexToRgba(primary, 0.4), hexToRgba(secondary, 0.22));
  }

  // Pass 2 ('source-over'): Menacing curved armored barbed scorpion stingers (1 central; twin at Tier 4)
  ctx.globalCompositeOperation = 'source-over';
  const drawStinger = (yOffset: number) => {
    ctx.save();
    ctx.translate(0, yOffset);

    const stingerGrad = ctx.createLinearGradient(-34 * vs, -20 * vs, 56 * vs, 10 * vs);
    stingerGrad.addColorStop(0, '#3b0764');
    stingerGrad.addColorStop(0.5, primary);
    stingerGrad.addColorStop(1, secondary);

    ctx.fillStyle = stingerGrad;
    ctx.beginPath();
    ctx.moveTo(-34 * vs, 12 * vs);
    ctx.bezierCurveTo(-10 * vs, -38 * vs, 32 * vs, -30 * vs, 56 * vs, 0);
    ctx.quadraticCurveTo(46 * vs, -6 * vs, 38 * vs, 4 * vs);
    ctx.bezierCurveTo(24 * vs, -12 * vs, 2 * vs, -18 * vs, -34 * vs, 12 * vs);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8 * vs;
    ctx.stroke();

    // Dripping neon acid-green venom globule at tip
    radialBloom(ctx, 56 * vs, 0, 14 * vs, '#ffffff', secondary);
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(56 * vs, 5 * vs, 4.5 * vs, 0, TAU);
    ctx.fill();

    ctx.restore();
  };

  if (tier >= 4) {
    drawStinger(-22 * vs);
    drawStinger(22 * vs);
  } else {
    drawStinger(0);
  }

  // Bubbling popping toxic bubbles scattered organically
  const bubbleCount = tier >= 4 ? 16 : tier === 3 ? 12 : 8;
  for (let b = 0; b < bubbleCount; b++) {
    const ba = (b / bubbleCount) * TAU + Math.sin(b * 3.1) * 3;
    const bd = (18 + (b % 4) * 12) * vs;
    const bx = 20 * vs + Math.cos(ba) * bd;
    const by = Math.sin(ba) * bd * 0.8;

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.5 * vs;
    ctx.beginPath();
    ctx.arc(bx, by, (3 + (b % 3)) * vs, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx - 1 * vs, by - 1 * vs, 1 * vs, 0, TAU);
    ctx.fill();
  }

  // Pass 4 ('lighter'): Razor venom needle highlight + jagged acid crackle sparks
  ctx.globalCompositeOperation = 'lighter';
  const sparkPts = drawJaggedPoints(32 * vs, 0, 56 * vs, 0, 5, 10 * vs, 81, nowSec * 22);
  tracePath(ctx, sparkPts);
  strokeDoublePass(ctx, secondary, 2.5 * vs, 0.65, '#ffffff', 1.2 * vs, 0.95);

  ctx.restore();
};

/** 3. renderSoulBell (soul_bell — Ethereal Spirit Bell/Lantern, Spectral Chime Waves & Soul-Fire) */
export const renderSoulBell: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const bs = sc * (tier >= 4 ? 1.54 : tier === 3 ? 1.36 : 1.2);
  const bellRock = Math.sin(nowSec * 18) * 0.28;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Mystical twilight aura bloom + 3 / 4 / 5 concentric spectral sonic chime shockwave arcs
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 66 * bs, hexToRgba(primary, 0.44), hexToRgba(secondary, 0.24));

  const waveCount = tier >= 4 ? 5 : tier === 3 ? 4 : 3;
  for (let r = 0; r < waveCount; r++) {
    const waveR = (24 + r * 16) * bs;
    const phase = (nowSec * 4 + r * 0.4) % 1;
    ctx.globalAlpha = (1 - phase) * 0.75;
    ctx.beginPath();
    ctx.arc(8 * bs, 0, waveR + phase * 12 * bs, -1.05, 1.05);
    strokeDoublePass(ctx, secondary, 3.2 * bs, 0.55, primary, 1.4 * bs, 0.85);
  }

  // Pass 2 ('source-over'): Ornate ghostly spirit bell rocking dramatically at (-6*bs, 0)
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.translate(-6 * bs, 0);
  ctx.rotate(bellRock);

  const bellGrad = ctx.createLinearGradient(-21 * bs, -23 * bs, 21 * bs, 23 * bs);
  bellGrad.addColorStop(0, primary);
  bellGrad.addColorStop(0.5, secondary);
  bellGrad.addColorStop(1, accent);

  ctx.fillStyle = bellGrad;
  ctx.beginPath();
  ctx.moveTo(0, -23 * bs);
  ctx.lineTo(4 * bs, -18 * bs);
  ctx.lineTo(21 * bs, 18 * bs);
  ctx.quadraticCurveTo(0, 26 * bs, -21 * bs, 18 * bs);
  ctx.lineTo(-4 * bs, -18 * bs);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8 * bs;
  ctx.stroke();

  // Swinging luminous clapper orb underneath
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(Math.sin(bellRock * 2) * 8 * bs, 22 * bs, 5 * bs, 0, TAU);
  ctx.fill();

  ctx.restore();

  // Pass 3 ('screen'): At Tier 3-4, 4 / 6 orbiting ghostly soul-fire wisps
  if (tier >= 3) {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'screen';
    const wispCount = tier >= 4 ? 6 : 4;
    for (let w = 0; w < wispCount; w++) {
      const wa = (w / wispCount) * TAU + nowSec * 6;
      const wx = Math.cos(wa) * 36 * bs;
      const wy = Math.sin(wa) * 22 * bs;
      radialBloom(ctx, wx, wy, 16 * bs, '#ffffff', hexToRgba(secondary, 0.6));
    }
  }

  // Pass 4 ('lighter'): Crisp #ffffff bell-rim chime highlight + 4-point soul-sparks
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 12 * bs, 0, 12 * bs, 12 * bs, nowSec * 10);
  ctx.fill();

  ctx.restore();
};

/** 4. renderVoidShards (void_shards — Eclipse Black-Hole Singularity & Orbiting Dark-Crystal Shards) */
export const renderVoidShards: SkillRenderer = ({ ctx, palette, x, y, dir, nowSec }) => {
  const { primary, secondary, accent, tier, scale: sc } = palette;
  const vs = sc * (tier >= 4 ? 1.58 : tier === 3 ? 1.4 : 1.22);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Pass 1 ('screen'): Intense violet-magenta gravitational accretion halo + 2 / 3 swirling lensing rings
  ctx.globalCompositeOperation = 'screen';
  radialBloom(ctx, 0, 0, 78 * vs, hexToRgba(secondary, 0.52), hexToRgba(primary, 0.34));

  const ringCount = tier >= 4 ? 3 : 2;
  for (let r = 0; r < ringCount; r++) {
    const tilt = 0.3 + r * 0.25;
    ctx.save();
    ctx.rotate(tilt + nowSec * (r % 2 === 0 ? 3 : -3));
    ctx.beginPath();
    ctx.ellipse(0, 0, (62 + r * 12) * vs, (20 + r * 6) * vs, 0, 0, TAU);
    strokeDoublePass(ctx, secondary, 3.5 * vs, 0.6, primary, 1.5 * vs, 0.9);
    ctx.restore();
  }

  // Pass 2 ('source-over'): Pitch-black Eclipse Black-Hole Singularity ringed by razor-bright photon ring
  ctx.globalCompositeOperation = 'source-over';
  const bhR = 28 * vs;

  ctx.fillStyle = '#03000a';
  ctx.beginPath();
  ctx.arc(0, 0, bhR, 0, TAU);
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, bhR, 0, TAU);
  strokeDoublePass(ctx, secondary, 5.0 * vs, 0.8, '#ffffff', 2.2 * vs, 0.98);

  // Pass 3 ('source-over'): 5 / 8 / 12 razor-sharp orbiting faceted dark-crystal void shards
  ctx.globalCompositeOperation = 'source-over';
  const shardCount = tier >= 4 ? 12 : tier === 3 ? 8 : 5;
  for (let s = 0; s < shardCount; s++) {
    const sa = (s / shardCount) * TAU + nowSec * 7 * dir;
    const srx = (52 + (s % 3) * 8) * vs;
    const sry = (30 + (s % 2) * 10) * vs;
    const sx = Math.cos(sa) * srx;
    const sy = Math.sin(sa) * sry;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sa + Math.PI / 2);

    const shardGrad = ctx.createLinearGradient(0, -12 * vs, 0, 12 * vs);
    shardGrad.addColorStop(0, '#1e1b4b');
    shardGrad.addColorStop(0.5, primary);
    shardGrad.addColorStop(1, '#03000a');

    ctx.fillStyle = shardGrad;
    ctx.beginPath();
    ctx.moveTo(0, -14 * vs);
    ctx.lineTo(5 * vs, 0);
    ctx.lineTo(0, 14 * vs);
    ctx.lineTo(-5 * vs, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * vs;
    ctx.stroke();

    ctx.restore();
  }

  // Pass 4 ('lighter'): Crackling dark-void rift sparks + crisp 4-point eclipse glints
  ctx.globalCompositeOperation = 'lighter';
  const riftPts = drawJaggedPoints(-24 * vs, 0, 24 * vs, 0, 5, 12 * vs, 99, nowSec * 28);
  tracePath(ctx, riftPts);
  strokeDoublePass(ctx, accent, 3.0 * vs, 0.65, '#ffffff', 1.5 * vs, 0.95);

  ctx.fillStyle = '#ffffff';
  drawFourPointStar(ctx, 0, 0, 16 * vs, 16 * vs, nowSec * 12);
  ctx.fill();

  ctx.restore();
};
