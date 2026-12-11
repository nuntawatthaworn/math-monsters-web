import { HIT_SPACING_MS, IMPACT_MS, MAX_SHIELD, type FightFx } from './fightConfig';
import type { Side } from './fightRules';

/** เป้าหมายของท่า (พิกัดนิ่ง); จุดเริ่มคำนวณจากอาวุธของผู้โจมตีทุกเฟรมใน FightArena */
export type Shot = { fx: FightFx; from: Side; t0: number; tx: number; color: string; hits: number };
export type Impact = { from: Side; t0: number; tx: number; color: string; damage: number; absorbed: number; healed: number; shielded: number };
export type Env = { ctx: CanvasRenderingContext2D; lw: number; lh: number; budget: { left: number } };
/** ox,oy = จุดปล่อยท่า (ปลายอาวุธ); bx = กลางตัวผู้โจมตี; my = กลางตัวเป้าหมาย */
export type Geo = { ox: number; oy: number; bx: number; my: number; ground: number };

/** ช่วงเวลาที่ท่าเริ่มวาด (หลังจากนั้นวาดแค่ผลกระทบและตัวเลขดาเมจ) */
const DUR: Record<FightFx, number> = {
  slash: 250,
  'purple-orb': IMPACT_MS,
  'wind-arrow': IMPACT_MS,
  'gold-beam': IMPACT_MS,
  'moon-crescent': IMPACT_MS + 200,
  meteor: IMPACT_MS + 4 * HIT_SPACING_MS,
  'arrow-rain': IMPACT_MS + 4 * HIT_SPACING_MS,
  'wing-revive': 900,
  ward: 650,
  fan: 900,
  spirit: 960,
  burst: 850,
  lightning: 960,
  quake: 900,
  'beast-charge': 900,
  drain: 800,
  'red-moon': 900,
  mist: 900,
  bats: 850,
  web: 950,
};
export const SHOT_LIFE = 1400;

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// อนุภาคทุกชนิดใช้งบ 80 ต่อเฟรมร่วมกัน
function dot(env: Env, x: number, y: number, r: number, color: string, alpha = 1) {
  if (env.budget.left <= 0 || alpha <= 0) return;
  env.budget.left -= 1;
  const { ctx } = env;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, TAU);
  ctx.fill();
}

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function crescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, dir: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, -1.2, 1.2);
  ctx.arc(r * 0.35, 0, r * 0.85, 1.2, -1.2, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function arrow(env: Env, x: number, y: number, color: string, dir: number) {
  const { ctx } = env;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  x = 0;
  y = 0;
  glow(ctx, color, 14);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 46, y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#e9fff1';
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x - 4, y - 5);
  ctx.lineTo(x - 4, y + 5);
  ctx.closePath();
  ctx.fill();
  // ขนนกปลายธนู
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 46, y);
  ctx.lineTo(x - 56, y - 8);
  ctx.lineTo(x - 52, y);
  ctx.lineTo(x - 56, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** วงกระจาย + ประกาย ตอนชน (อายุ 0–400 ms) */
export function drawImpact(env: Env, x: number, y: number, age: number, color: string, sparks = 12) {
  if (age < 0 || age > 400) return;
  const { ctx } = env;
  const p = age / 400;
  glow(ctx, color, 18);
  ctx.globalAlpha = 1 - p;
  ctx.strokeStyle = color;
  ctx.lineWidth = 6 * (1 - p) + 1;
  ctx.beginPath();
  ctx.arc(x, y, 20 + p * 110, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * TAU;
    const r = 20 + p * 120;
    dot(env, x + Math.cos(a) * r, y + Math.sin(a) * r, 3 * (1 - p) + 1, '#fff3d6', 1 - p);
  }
}

/** ตัวเลขดาเมจลอยขึ้นตอนชน 0.8 วินาที */
export function drawDamage(env: Env, s: Impact, hit: number, my: number, sourceX: number) {
  if (hit < 0 || hit > 800) return;
  const { ctx } = env;
  const q = hit / 800;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1 - q;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0b0716';
  ctx.fillStyle = '#ffffff';
  glow(ctx, s.color, 12);
  const text = s.absorbed > 0 ? `โล่ -${s.absorbed}${s.damage > 0 ? ` · HP -${s.damage}` : ''}` : `-${s.damage}`;
  const x = s.tx + (s.t0 % 3 - 1) * 40;
  const y = Math.max(40, my - 110 - q * 120); // สนามใหญ่/ตัวสูง: ตัวเลขห้ามหลุดขอบบน
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  if (s.healed > 0 || s.shielded > 0) {
    const gain = s.healed > 0 ? `HP +${s.healed}` : `โล่ +${s.shielded}`;
    ctx.fillStyle = s.healed > 0 ? '#afffba' : '#a8dcff';
    ctx.strokeText(gain, sourceX, y);
    ctx.fillText(gain, sourceX, y);
  }
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.stroke();
}

export function drawWard(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, shield: number, color: string) {
  ctx.save();
  glow(ctx, color, 20);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.25 + 0.6 * shield / MAX_SHIELD;
  ring(ctx, x, y, Math.min(h * 0.36, 190), h * 0.48);
  ctx.restore();
}

/** แสงรวมที่อาวุธก่อนปล่อยสกิล */
export function drawSkillWindup(ctx: CanvasRenderingContext2D, geo: Geo, p: number, color: string) {
  if (p <= 0 || p >= 1) return;
  const radius = 62 * (1 - p) + 15;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.fillStyle = '#fff8ff';
  ctx.lineWidth = 3.5;
  ctx.globalAlpha = Math.min(1, p * 5);
  glow(ctx, color, 19);
  ring(ctx, geo.ox, geo.oy, radius, radius);
  for (let i = 0; i < 6; i++) {
    const angle = i * TAU / 6 + p * 1.5;
    const x = geo.ox + Math.cos(angle) * radius;
    const y = geo.oy + Math.sin(angle) * radius;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(geo.ox + (x - geo.ox) * 0.65, geo.oy + (y - geo.oy) * 0.65);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(geo.ox, geo.oy, 4 + 14 * p, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawUltimateBlast(env: Env, x: number, y: number, age: number, color: string) {
  if (age < 0 || age >= 520) return;
  const { ctx } = env;
  const p = age / 520;
  const spread = 1 - (1 - p) ** 2;
  const radius = 52 + spread * 240;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = (1 - p) ** 2;
  const core = ctx.createRadialGradient(x, y, 0, x, y, radius);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.28, color);
  core.addColorStop(1, 'transparent');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  glow(ctx, color, 24);
  ctx.strokeStyle = '#fff4ff';
  ctx.lineWidth = 8 * (1 - p) + 2;
  ring(ctx, x, y, radius, radius * 0.78);
  ctx.strokeStyle = color;
  ring(ctx, x, y, radius * 1.26, radius);
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12 + 0.23;
    const r = radius * (i % 2 === 0 ? 1.3 : 1.65);
    ctx.moveTo(x + Math.cos(a) * radius * 0.75, y + Math.sin(a) * radius * 0.62);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.78);
  }
  ctx.stroke();
  ctx.restore();
}

/** วาดท่าหนึ่งครั้ง; age = ms นับจากตอนเริ่มท่า */
export function drawShot(env: Env, s: Shot, age: number, geo: Geo) {
  if (age > DUR[s.fx] + (s.fx === 'slash' ? (s.hits - 1) * HIT_SPACING_MS : 0)) return;
  const { ctx } = env;
  const { tx, color } = s;
  const { ox: ax, oy: ay, bx, my, ground } = geo;
  const dir = s.from === 0 ? 1 : -1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const progress = clamp01(age / DUR[s.fx]);

  switch (s.fx) {
    case 'slash': {
      // เส้นโค้งสามชั้นที่ตัวเป้าหมาย: เงากว้างสีแดง, เส้นกลาง, แกนขาว
      const local = age - Math.min(Math.floor(age / HIT_SPACING_MS), s.hits - 1) * HIT_SPACING_MS;
      const p = clamp01(local / 250);
      glow(ctx, color, 22);
      for (const [w, a, c] of [[16, 0.35, color], [7, 0.9, color], [2.5, 1, '#ffffff']] as const) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        const tilt = Math.min(Math.floor(age / HIT_SPACING_MS), s.hits - 1) * 1.1;
        const start = dir === 1 ? -2.3 + tilt : Math.PI - 2.3 + tilt;
        ctx.arc(tx, my, 90, start, start + 1.8 * p);
        ctx.stroke();
      }
      break;
    }
    case 'purple-orb': {
      // ลูกไฟออกจากปลายคทา
      const p = clamp01(age / IMPACT_MS);
      const y = lerp(ay, my, p);
      for (let i = 0; i < 8; i++) {
        const q = clamp01(p - i * 0.035);
        dot(env, lerp(ax, tx, q), lerp(ay, my, q), 20 - i * 1.5, color, (1 - i / 8) * 0.45);
      }
      const x = lerp(ax, tx, p);
      glow(ctx, color, 28);
      const g = ctx.createRadialGradient(x, y, 2, x, y, 26);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, color);
      g.addColorStop(1, 'rgba(90,0,140,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, TAU);
      ctx.fill();
      break;
    }
    case 'wind-arrow': {
      // ลูกศรออกจากคันธนู
      const p = clamp01(age / IMPACT_MS);
      arrow(env, lerp(ax, tx, p), lerp(ay, my, p), color, dir);
      break;
    }
    case 'gold-beam': {
      // ลำแสงออกจากหัวคทา
      const p = clamp01(age / IMPACT_MS);
      glow(ctx, color, 20);
      ctx.globalAlpha = 1 - p * 0.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 12 * (1 - p) + 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(lerp(ax, tx, p), lerp(ay, my, p));
      ctx.stroke();
      if (p > 0.3) {
        for (let i = 0; i < 6; i++) {
          const a = i * (TAU / 6) + age * 0.005;
        dot(env, lerp(ax, tx, p) + Math.cos(a) * 26, lerp(ay, my, p) + Math.sin(a) * 26, 3, '#ffe27a', 1 - p);
        }
      }
      break;
    }
    case 'moon-crescent': {
      // พระจันทร์เสี้ยวสองดวงพุ่งจากปลายดาบ + ฝุ่นแดงตามหลัง + แฟลชจอ 10%
      const p = clamp01(age / IMPACT_MS);
      if (age < 120) {
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = '#ff3b4e';
        ctx.fillRect(0, 0, env.lw, env.lh);
      }
      glow(ctx, color, 26);
      const x = lerp(ax, tx, p);
      const y = lerp(ay, my - 30, p);
      ctx.globalAlpha = 1 - clamp01((age - IMPACT_MS) / 200);
      crescent(ctx, x, y, 62, color, dir);
      crescent(ctx, lerp(ax, tx, clamp01(p - 0.12)), lerp(ay, my + 25, clamp01(p - 0.12)), 48, color, dir);
      for (let i = 0; i < 12; i++) {
        dot(env, x - i * 16 * dir, y + Math.sin(i * 1.7 + age * 0.01) * 18, 4.5 - i * 0.25, '#ff5a6e', 0.7 - i * 0.05);
      }
      break;
    }
    case 'meteor': {
      for (let i = 0; i < s.hits; i++) {
        const local = age - i * HIT_SPACING_MS;
        if (local < 0 || local > IMPACT_MS) continue;
        const p = local / IMPACT_MS;
        const y = lerp(-10, my, p * p);
        const x = tx + (1 - p) * (i % 2 ? 1 : -1) * (i + 1) * 65;
        for (let j = 0; j < 8; j++) dot(env, x, y - j * 16, 30 - j * 3, color, (1 - j / 8) * 0.35);
        glow(ctx, color, 30);
        const g = ctx.createRadialGradient(x, y, 4, x, y, 42);
        g.addColorStop(0, '#05010b');
        g.addColorStop(0.7, '#1a0630');
        g.addColorStop(1, color);
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, s.hits === 1 ? 40 : 28, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      break;
    }
    case 'arrow-rain': {
      // ธนูทยอยออกจากคันธนูตามจำนวนจังหวะของท่า
      for (let i = 0; i < s.hits; i++) {
        const local = age - i * HIT_SPACING_MS;
        if (local < 0 || local > IMPACT_MS) continue;
        const yEnd = my + (i - (s.hits - 1) / 2) * 18;
        const p = local / IMPACT_MS;
        arrow(env, lerp(ax, tx, p), lerp(ay, yEnd, p), color, dir);
      }
      break;
    }
    case 'wing-revive': {
      // ปีกทองขยายและกระพือรอบตัวผู้ใช้ + อนุภาคทองลอยขึ้นหาตัวเอง
      const p = clamp01(age / 800);
      const flap = Math.sin(age * 0.02);
      const span = 30 + 40 * Math.sin(p * Math.PI) + 8 * flap;
      glow(ctx, color, 24);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        ctx.globalAlpha = 1 - p * 0.4;
        ctx.beginPath();
        ctx.moveTo(bx + side * 6, my - 10);
        ctx.quadraticCurveTo(bx + side * (span + 40), my - 90 - 10 * flap, bx + side * (span + 10), my - 30);
        ctx.quadraticCurveTo(bx + side * (span + 10), my + 10, bx + side * 6, my + 6);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i++) {
        const rise = (age * 0.12 + i * 57) % 320;
        const x = bx + (i % 2 ? 1 : -1) * (12 + ((i * 17) % 36));
        dot(env, x, my + 40 - rise, 2.5, color, 1 - rise / 320);
      }
      break;
    }
    case 'ward': {
      glow(ctx, color, 22);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 1 - progress;
      ring(ctx, bx, my, 42 + progress * 100, 70 + progress * 130);
      crescent(ctx, lerp(ax, tx, clamp01(age / IMPACT_MS)), my, 50, color, dir);
      break;
    }
    case 'fan': {
      glow(ctx, color, 16);
      ctx.strokeStyle = color;
      for (let i = -3; i <= 3; i++) {
        const p = clamp01((age - Math.abs(i) * 32) / IMPACT_MS);
        const x = lerp(ax, tx, p);
        const y = lerp(ay, my + i * 44, p);
        ctx.globalAlpha = (1 - progress) * 0.8;
        ctx.lineWidth = 7 - Math.abs(i);
        ctx.beginPath();
        ctx.moveTo(lerp(ax, x, 0.72), lerp(ay, y, 0.72));
        ctx.lineTo(x, y);
        ctx.stroke();
        dot(env, x, y, 5 + 4 * p, color, 1 - progress);
      }
      break;
    }
    case 'lightning': {
      const beat = Math.min(Math.floor(age / HIT_SPACING_MS), s.hits - 1);
      const p = clamp01(age / 230);
      glow(ctx, color, 25);
      ctx.strokeStyle = color;
      ctx.globalAlpha = (1 - progress) * (0.7 + 0.3 * Math.cos(age / 22));
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let i = 1; i <= 9; i++) {
        const q = i / 9 * p;
        ctx.lineTo(lerp(ax, tx, q), lerp(ay, my, q) + (i % 2 ? -1 : 1) * Math.sin(i * 1.9 + beat) * 32);
      }
      ctx.stroke();
      break;
    }
    case 'spirit':
    case 'drain': {
      const draining = s.fx === 'drain' && age > IMPACT_MS;
      const p = draining ? clamp01((age - IMPACT_MS) / 300) : clamp01(age / IMPACT_MS);
      glow(ctx, color, 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const q = clamp01(p - 0.11 * i);
        const x = draining ? lerp(tx, bx, q) : lerp(ax, tx, q);
        ctx.globalAlpha = (1 - i / 4) * (1 - progress);
        ring(ctx, x, my + i * 12, 26 + 9 * i, 51 + 5 * i);
        dot(env, x, my - 40 + i * 12, 12 - i * 2, color, (1 - progress) * 0.65);
      }
      break;
    }
    case 'burst':
    case 'quake':
    case 'beast-charge': {
      if (age < IMPACT_MS) {
        if (s.fx === 'beast-charge') {
          glow(ctx, color, 14);
          ctx.fillStyle = color;
          for (let i = 0; i < 3; i++) {
            const p = clamp01((age - i * 70) / (IMPACT_MS - i * 70));
            const stride = 11 * Math.sin(age / 40 + i);
            ctx.save();
            ctx.translate(lerp(bx, tx, p), ground - 24 - i * 16 - 24 * Math.sin(Math.PI * p));
            ctx.scale(dir, 1);
            ctx.globalAlpha = p * (1 - 0.22 * i);
            ctx.beginPath();
            ctx.moveTo(-55, -22);
            ctx.lineTo(-21, -13);
            ctx.lineTo(17, -17);
            ctx.lineTo(23, -27);
            ctx.lineTo(29, -20);
            ctx.lineTo(43, -15);
            ctx.lineTo(45, -7);
            ctx.lineTo(26, -3);
            ctx.lineTo(29 + stride, 15);
            ctx.lineTo(18 + stride, 15);
            ctx.lineTo(9, 1);
            ctx.lineTo(-13, 1);
            ctx.lineTo(-18 - stride, 13);
            ctx.lineTo(-30 - stride, 13);
            ctx.lineTo(-24, -2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else {
          const p = age / IMPACT_MS;
          const x = lerp(ax, tx, p);
          const y = lerp(ay, my, p);
          glow(ctx, color, 22);
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.globalAlpha = 0.9;
          ring(ctx, x, y, 19 + p * 20, 22 + p * 14);
          dot(env, x, y, 7 + p * 9, '#fff1ff', 0.9);
          for (let i = 1; i <= 5; i++) {
            dot(env, x - dir * i * 13 * p, y + Math.sin(i * 2 + age / 32) * 11, 9 - i, color, 0.8);
          }
        }
        break;
      }
      const quake = s.fx !== 'burst';
      const p = (age - IMPACT_MS) / (DUR[s.fx] - IMPACT_MS);
      const y = quake ? ground : my;
      drawImpact(env, tx, y, age - IMPACT_MS, color);
      if (quake) {
        glow(ctx, color, 16);
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx - 170 * p, y + 16);
        for (let i = 1; i <= 8; i++) ctx.lineTo(tx + (i - 4) * 42 * p, y + (i % 2 ? -4 : 22));
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          dot(env, tx + (i - 4) * p * 48, y - Math.sin(Math.PI * p) * (25 + i * 13), 5, color, 1 - p);
        }
      }
      break;
    }
    case 'red-moon': {
      glow(ctx, color, 30);
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = (1 - progress) * (1 - i * 0.2);
        const r = 55 + progress * 100 + i * 19;
        ring(ctx, tx, my - 95, r, r);
        crescent(ctx, tx + (i - 1) * 32, my + i * 16, 45, color, dir);
      }
      break;
    }
    case 'mist':
    case 'web': {
      const p = clamp01(age / IMPACT_MS);
      const x = lerp(ax, tx, p);
      const y = lerp(ay, my, p);
      glow(ctx, color, 15);
      if (s.fx === 'mist') {
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + age / 250;
          const px = x + Math.cos(a) * i * 9 * p;
          const py = y + Math.sin(a) * i * 5 * p;
          dot(env, px, py, 13 + 24 * p, color, 0.23 * (1 - progress));
          if (i % 3 !== 0) continue;
          ctx.globalAlpha = 0.9 * (1 - progress);
          ctx.beginPath();
          ctx.moveTo(px - dir * (44 + p * 50), py + 17);
          ctx.quadraticCurveTo(px - dir * 19, py - 25, px, py);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 1 - progress;
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 8; i++) {
          const a = i * TAU / 8;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * 150 * p, y + Math.sin(a) * 150 * p);
          ctx.stroke();
        }
        ring(ctx, x, y, 50 * p, 50 * p);
        ring(ctx, x, y, 100 * p, 100 * p);
      }
      break;
    }
    case 'bats': {
      const p = age <= IMPACT_MS ? age / IMPACT_MS : 1 - (age - IMPACT_MS) / (DUR[s.fx] - IMPACT_MS);
      glow(ctx, color, 16);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 1 - progress;
      for (let i = 0; i < 9 && env.budget.left > 0; i++) {
        env.budget.left--;
        const a = i * TAU / 9 + age / 100;
        const x = lerp(bx, tx, p) + 70 * Math.cos(a);
        const y = my + 60 * Math.sin(a);
        const flap = 7 + Math.sin(a + age / 22) * 8;
        ctx.beginPath();
        ctx.moveTo(x - 16, y - flap);
        ctx.quadraticCurveTo(x - 8, y - flap - 5, x, y);
        ctx.quadraticCurveTo(x + 8, y - flap - 5, x + 16, y - flap);
        ctx.stroke();
      }
      break;
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}
