import type { Env, Geo, Shot } from './fightEffects';
import { IMPACT_MS, type FighterId } from './fightConfig';

const TAIL_MS = 260; // เวลา fade หลังจังหวะกระทบ
const FADE_IN_MS = 70;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t: number): number => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

// สุ่มแบบกำหนดแน่นอน (ไม่ใช้ Math.random)
const hash = (i: number, seed: number): number => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ขอโควตาอนุภาคจาก budget
const take = (env: Env, want: number): number => {
  const n = Math.min(want, env.budget.left);
  env.budget.left -= n;
  return n;
};

// alpha รวม: fade-in สั้น ๆ ตอนเริ่ม และ fade-out หลัง impact
const masterAlpha = (age: number): number => {
  const fin = clamp01(age / FADE_IN_MS);
  const fout = age <= IMPACT_MS ? 1 : 1 - clamp01((age - IMPACT_MS) / TAIL_MS);
  return fin * fout;
};

/* ───────────── moon-blade: จันทร์กวาดวงกว้าง ───────────── */

const crescentPath = (ctx: CanvasRenderingContext2D, dir: number, h: number, bulge: number): void => {
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.quadraticCurveTo(dir * bulge * 2, 0, 0, h); // ขอบนอก (หน้า)
  ctx.quadraticCurveTo(dir * bulge * 0.5, 0, 0, -h); // ขอบใน
  ctx.closePath();
};

const drawMoonCrescent = (env: Env, shot: Shot, age: number, geo: Geo): void => {
  const { ctx } = env;
  const dir = shot.from === 0 ? 1 : -1;
  const p = clamp01(age / IMPACT_MS);
  const a = masterAlpha(age);
  const y0 = geo.oy;
  const y1 = geo.my;
  const grow = 0.7 + 0.3 * easeOut(p);

  // เงาตามหลัง (ghost) สูงสุด 4 ชิ้น ตามโควตา
  const ghosts = take(env, 4);
  for (let k = ghosts; k >= 0; k--) {
    const pp = clamp01(p - k * 0.07);
    const e = easeInOut(pp);
    const cx = geo.ox + (shot.tx - geo.ox) * e;
    const cy = y0 + (y1 - y0) * e - Math.sin(pp * Math.PI) * 26;
    const ga = a * (k === 0 ? 1 : 0.28 / k);
    if (ga <= 0.01) continue;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(dir * -0.28);
    ctx.globalAlpha = ga;
    const h = 64 * grow;
    const bulge = 30 * grow;
    const g = ctx.createLinearGradient(-dir * 6, -h, dir * bulge * 2, h);
    g.addColorStop(0, '#ff1744');
    g.addColorStop(0.55, '#c2185b');
    g.addColorStop(1, '#7c4dff');
    // รัศมีเรือง (เส้นหนาโปร่ง แทน shadowBlur)
    crescentPath(ctx, dir, h, bulge);
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(170, 40, 140, 0.35)';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = g;
    ctx.fill();
    if (k === 0) {
      // ขอบคมสว่างด้านหน้า
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffd6f2';
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(dir * bulge * 2, 0, 0, h);
      ctx.stroke();
    }
    ctx.restore();
  }

  // หลัง impact: รอยฟันตัดผ่านเป้า
  if (age >= IMPACT_MS) {
    const t = clamp01((age - IMPACT_MS) / TAIL_MS);
    const len = 70 + 40 * easeOut(t);
    ctx.save();
    ctx.translate(shot.tx, geo.my);
    ctx.rotate(dir * -0.6);
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(124, 77, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff5c8a';
    ctx.stroke();
    ctx.restore();
  }
};

/* ───────────── crimson-warrior: ดาบเพลิงกระแทกพื้น (รอยแยกลาวา) ───────────── */

const FISSURE_SEGS = 18;

const fissurePoint = (i: number, x0: number, x1: number, gy: number): { x: number; y: number } => {
  const t = i / FISSURE_SEGS;
  const jitter = i === 0 || i === FISSURE_SEGS ? 0 : (hash(i, 3) - 0.5) * 12;
  return { x: x0 + (x1 - x0) * t, y: gy + jitter };
};

const drawLavaFissure = (env: Env, shot: Shot, age: number, geo: Geo): void => {
  const { ctx } = env;
  const dir = shot.from === 0 ? 1 : -1;
  const a = masterAlpha(age);
  const p = easeOut(clamp01(age / IMPACT_MS));
  const x0 = geo.bx + dir * 34;
  const x1 = shot.tx;
  const reveal = Math.max(1, Math.floor(p * FISSURE_SEGS));
  const gy = geo.ground;

  ctx.save();
  ctx.globalAlpha = a;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // วาดรอยแยก 3 ชั้น: ขอบดำ → ส้ม → แกนเหลืองขาว
  const layers: Array<[number, string]> = [
    [11, 'rgba(30, 8, 0, 0.8)'],
    [6, '#ff6d00'],
    [2.5, '#ffe082'],
  ];
  for (const [w, c] of layers) {
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.beginPath();
    for (let i = 0; i <= reveal; i++) {
      const pt = fissurePoint(i, x0, x1, gy);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    // กิ่งแตกแขนง ทุก 3 ช่วง
    ctx.lineWidth = w * 0.55;
    ctx.beginPath();
    for (let i = 2; i <= reveal; i += 3) {
      const pt = fissurePoint(i, x0, x1, gy);
      const up = hash(i, 9) > 0.5 ? -1 : 1;
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + dir * 8, pt.y + up * (6 + hash(i, 5) * 8));
    }
    ctx.stroke();
  }

  // ประกายลาวา
  const sparks = take(env, 16);
  if (sparks > 0) {
    const tt = age / 1000;
    for (let i = 0; i < sparks; i++) {
      const seg = Math.floor(hash(i, 1) * reveal);
      const pt = fissurePoint(seg, x0, x1, gy);
      const life = (tt * 1.6 + hash(i, 2)) % 1;
      const sx = pt.x + (hash(i, 4) - 0.5) * 16 + dir * life * 10;
      const sy = pt.y - life * (26 + hash(i, 6) * 46) + life * life * 30;
      const sz = 1.5 + hash(i, 7) * 2;
      ctx.globalAlpha = a * (1 - life);
      ctx.fillStyle = life < 0.4 ? '#fff3b0' : '#ff8a00';
      ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
    }
  }

  if (age >= IMPACT_MS) {
    const t = clamp01((age - IMPACT_MS) / TAIL_MS);
    ctx.globalAlpha = a * 0.8;
    ctx.strokeStyle = '#ff6d00';
    ctx.lineWidth = 4 - 2 * t;
    ctx.beginPath();
    ctx.ellipse(shot.tx, gy, 20 + 60 * easeOut(t), 7 + 14 * easeOut(t), 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffc35c';
    for (let i = 0, n = take(env, 12); i < n; i++) {
      const x = shot.tx + (i - 5.5) * (5 + 13 * t) * dir;
      const height = (65 + hash(i, 2) * 105) * Math.sin(Math.PI * t);
      ctx.fillRect(x, gy - height, 2 + 3 * (1 - t), 6 + 12 * (1 - t));
    }
  }
  ctx.restore();
};

/* ───────────── storm-ranger: ธนูลมเกาะเป้า (ลูกศรกระดูกสีมิ้นต์ ×3) ───────────── */

const drawBoneArrow = (ctx: CanvasRenderingContext2D, len: number): void => {
  // วาดในแกนท้องถิ่น ปลายลูกศรชี้ +x
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#b9ffe3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  // ข้อกระดูกที่ท้ายเพลา
  ctx.fillStyle = '#e8fff5';
  ctx.beginPath();
  ctx.arc(-len, -2.5, 3, 0, Math.PI * 2);
  ctx.moveTo(-len + 3, 2.5);
  ctx.arc(-len, 2.5, 3, 0, Math.PI * 2);
  ctx.fill();
  // หัวลูกศรสามเหลี่ยมโปร่งแสง
  ctx.fillStyle = '#6dffc0';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-2, -6);
  ctx.lineTo(-2, 6);
  ctx.closePath();
  ctx.fill();
  // ขนนกวิญญาณ
  ctx.strokeStyle = 'rgba(160, 255, 220, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-len + 4, 0);
  ctx.lineTo(-len - 4, -7);
  ctx.moveTo(-len + 4, 0);
  ctx.lineTo(-len - 4, 7);
  ctx.stroke();
};

const drawSpectralArrows = (env: Env, shot: Shot, age: number, geo: Geo): void => {
  const { ctx } = env;
  const dir = shot.from === 0 ? 1 : -1;
  const a = masterAlpha(age);
  const tx = shot.tx;
  const ty = geo.my;
  // จุดเริ่มต้น 3 ทิศ: สูง/กลาง/ต่ำ แล้วบรรจบที่เป้า
  const offsets = [-1, 0, 1];

  ctx.save();
  for (let i = 0; i < 3; i++) {
    const e = easeInOut(age / (IMPACT_MS - (2 - i) * 20));
    const sy = geo.oy + offsets[i] * 46;
    const sx = geo.ox + dir * (i === 1 ? 0 : 14);
    // เส้นโค้งเบซิเยร์ กำลังสอง จุดควบคุมยกขึ้นสูง
    const cx = sx + (tx - sx) * 0.5;
    const cy = Math.min(sy, ty) - 60 - i * 14;
    const bez = (t: number): { x: number; y: number } => {
      const u = 1 - t;
      return {
        x: u * u * sx + 2 * u * t * cx + t * t * tx,
        y: u * u * sy + 2 * u * t * cy + t * t * ty,
      };
    };
    const pos = bez(e);
    const ahead = bez(Math.min(1, e + 0.02));
    const behind = bez(Math.max(0, e - 0.02));
    const ang = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);

    // ทางเงาวิญญาณ
    const trail = take(env, 5);
    for (let k = 1; k <= trail; k++) {
      const tp = bez(Math.max(0, e - k * 0.035));
      ctx.globalAlpha = a * 0.4 * (1 - k / (trail + 1));
      ctx.fillStyle = '#7dffd0';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 3.2 - k * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(ang);
    ctx.globalAlpha = a;
    drawBoneArrow(ctx, 30);
    ctx.restore();
  }

  // วงตราผนึกมิ้นต์เกาะเป้า ขยายตามการรวมตัว
  const progress = easeInOut(age / IMPACT_MS);
  ctx.globalAlpha = a * (0.25 + 0.6 * progress);
  ctx.strokeStyle = '#7dffd0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, 46 - 24 * progress, 0, Math.PI * 2);
  ctx.stroke();
  if (age >= IMPACT_MS) {
    const t = clamp01((age - IMPACT_MS) / TAIL_MS);
    ctx.globalAlpha = a * 0.8;
    ctx.strokeStyle = '#d9fff0';
    ctx.lineWidth = 3 - 2 * t;
    ctx.beginPath();
    ctx.arc(tx, ty, 22 + 40 * easeOut(t), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
};

/* ───────────── จุดเข้าใช้งานหลัก ───────────── */

export function drawSignatureSkill(env: Env, shot: Shot, age: number, geo: Geo, fighter: FighterId): boolean {
  if (fighter !== 'moon-blade' && fighter !== 'crimson-warrior' && fighter !== 'storm-ranger') return false;
  // จบแอนิเมชันแล้ว: ยังคืน true (เป็นเจ้าของท่า) แต่ไม่วาด
  if (age < 0 || age > IMPACT_MS + TAIL_MS) return true;

  env.ctx.save();
  env.ctx.globalCompositeOperation = 'lighter';
  env.ctx.shadowBlur = 0;
  try {
    if (fighter === 'moon-blade') drawMoonCrescent(env, shot, age, geo);
    else if (fighter === 'crimson-warrior') drawLavaFissure(env, shot, age, geo);
    else drawSpectralArrows(env, shot, age, geo);
  } finally {
    env.ctx.restore();
  }
  return true;
}
