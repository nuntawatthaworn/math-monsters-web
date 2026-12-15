import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawBasicAttackDetails } from './basicAttackEffects';
import { drawFightFxArt, drawFighter, FIGHTER_ANCHOR, loadedFightBackground } from './fighterArt';
import { drawDamage, drawImpact, drawShot, drawSkillWindup, drawUltimateBlast, drawWard, SHOT_LIFE, type Env, type Impact, type Shot } from './fightEffects';
import { FIGHTERS, HIT_SPACING_MS, IMPACT_MS, MELEE_MOVES, SLOW, type FighterId } from './fightConfig';
import { FIGHTER_FRAMING, MAX_POSE_REACH, STANDARD_BODY_HEIGHT, fighterPoseBounds, type FighterPose } from './fighterFraming';
import { comboBonus, type Move, type Side } from './fightRules';
import { drawSignatureSkill } from './signatureSkillEffects';

export type FightArenaHandle = {
  play: (from: Side, fighter: FighterId, move: Move, startedAt?: number) => void;
  impact: (from: Side, fighter: FighterId, move: Move, damage: number, absorbed: number, healed: number, shielded: number, startedAt?: number) => void;
  reset: () => void;
};
type Props = {
  background: number;
  fighters: readonly [FighterId, FighterId];
  streak: readonly [number, number];
  shields: readonly [number, number];
  onShake: () => void;
};

// พิกัดตรรกะ: กว้าง 1280 หน่วยเสมอ; ความสูงตามอัตราส่วนของกรอบ (ดูด้านล่าง)
const LW = 1280;
const SIDE_X = [275, 1005] as const;
const SIDES = [0, 1] as const;
const RETURN_MS = 320;
const HURT_MS = 280;
const CUT_IN_MS = 370;
const FX_STYLE = {
  basic: { shade: 0.28, size: 0.74, hold: 55, fade: 175 },
  skill: { shade: 0.50, size: 0.96, hold: 85, fade: 205 },
  ultimate: { shade: 0.62, size: 1.13, hold: 110, fade: 240 },
} as const;
const STARS = Array.from({ length: 70 }, (_, i) => ({ fx: (i * 0.618034) % 1, fy: (i * 0.381966) % 1, phase: i }));

type AttackShot = Shot & { fighter: FighterId; move: Move; melee: boolean; release: number; contactX?: number };
type ArenaImpact = Impact & { fighter: FighterId; kind: Move['kind']; ultimate: boolean; shake: boolean };

const clamp01 = (p: number) => Math.min(1, Math.max(0, p));
const ease = (p: number) => p * p * (3 - 2 * p);

function attackOpacity(age: number, release: number, kind: Move['kind']) {
  const { hold, fade } = FX_STYLE[kind];
  return clamp01((age - release) / 35) * (1 - ease(clamp01((age - IMPACT_MS - hold) / fade)));
}

function drawFootShadow(ctx: CanvasRenderingContext2D, x: number, y: number, height: number) {
  ctx.save();
  ctx.translate(x, y + height * 0.012);
  ctx.scale(height * 0.32, height * 0.05);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, 'rgba(5, 2, 12, 0.88)');
  shadow.addColorStop(0.5, 'rgba(5, 2, 12, 0.58)');
  shadow.addColorStop(1, 'rgba(5, 2, 12, 0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawUltimateCutIn(ctx: CanvasRenderingContext2D, shot: AttackShot, age: number, lh: number, now: number, split: boolean) {
  const alpha = Math.min(clamp01(age / 75), clamp01((CUT_IN_MS - age) / 80));
  const dir = shot.from === 0 ? 1 : -1;
  const width = split ? LW / 2 : LW;
  const left = split ? shot.from * width : 0;
  const center = left + width / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, 0, width, lh);
  ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(5, 2, 14, 0.88)';
  ctx.fillRect(left, 0, width, lh);

  const band = ctx.createLinearGradient(left, 0, left + width, 0);
  band.addColorStop(0, 'transparent');
  band.addColorStop(0.5, shot.color);
  band.addColorStop(1, 'transparent');
  ctx.globalAlpha = alpha * 0.4;
  ctx.fillStyle = band;
  ctx.fillRect(left, lh * 0.24, width, lh * 0.52);

  ctx.globalAlpha = alpha;
  const portraitX = (split ? center : SIDE_X[shot.from]) - dir * (78 - 55 * ease(clamp01(age / 150)));
  const portraitHeight = Math.min(lh * 1.28, 670);
  const top = Math.min(fighterPoseBounds(shot.fighter, 'skill', portraitHeight).y, -portraitHeight * 1.08);
  drawFighter(ctx, shot.fighter, portraitX, lh * 0.03 - top,
    portraitHeight / FIGHTER_FRAMING[shot.fighter].stature, now, dir < 0, 'skill');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.min(60, lh * 0.12)}px system-ui, sans-serif`;
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#10061d';
  ctx.fillStyle = '#fff5ff';
  const titleX = split ? center : center + dir * 230;
  const titleY = lh * (split ? 0.73 : 0.5);
  ctx.strokeText(shot.move.name, titleX, titleY, split ? width - 45 : 730);
  ctx.fillText(shot.move.name, titleX, titleY, split ? width - 45 : 730);
  ctx.restore();
}

function drawSky(ctx: CanvasRenderingContext2D, lh: number, gy: number, time: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, '#05030d');
  sky.addColorStop(1, '#1c1038');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LW, gy);

  ctx.shadowColor = '#e9d8ff';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f5ecff';
  ctx.beginPath();
  ctx.arc(1080, lh * 0.18, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  for (const star of STARS) {
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time / 600 + star.phase));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(star.fx * LW, star.fy * gy * 0.8, 2, 2);
  }
  ctx.globalAlpha = 1;

  const ground = ctx.createLinearGradient(0, gy, 0, lh);
  ground.addColorStop(0, '#15092a');
  ground.addColorStop(1, '#050309');
  ctx.fillStyle = ground;
  ctx.fillRect(0, gy, LW, lh - gy);
  ctx.strokeStyle = 'rgba(180,92,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, gy);
  ctx.lineTo(LW, gy);
  ctx.stroke();
}

function drawBackground(ctx: CanvasRenderingContext2D, img: HTMLImageElement, lh: number) {
  const scale = Math.max(LW / img.naturalWidth, lh / img.naturalHeight);
  const width = img.naturalWidth * scale;
  const height = img.naturalHeight * scale;
  // Keep the bottom of the artwork in view so the feet stay on the foreground floor.
  ctx.drawImage(img, (LW - width) / 2, lh - height, width, height);
  ctx.fillStyle = 'rgba(5, 3, 13, 0.22)';
  ctx.fillRect(0, 0, LW, lh);
}

export const FightArena = forwardRef<FightArenaHandle, Props>(function FightArena({ background, fighters, streak, shields, onShake }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ background, fighters, streak, shields, onShake });
  latest.current = { background, fighters, streak, shields, onShake };
  const shots = useRef<AttackShot[]>([]);
  const impacts = useRef<ArenaImpact[]>([]);
  const positions = useRef<number[]>([...SIDE_X]);
  useImperativeHandle(ref, () => ({
    play(from, fighter, move, startedAt = performance.now()) {
      const melee = MELEE_MOVES[fighter]?.includes(move.kind) ?? false;
      const release = move.kind === 'ultimate' ? CUT_IN_MS : move.kind === 'skill' ? 210 : melee ? 310 : 105;
      shots.current.push({
        fx: move.fx, from, t0: startedAt, tx: SIDE_X[1 - from],
        color: FIGHTERS[fighter].color, hits: move.beats ?? 1, fighter, move, melee, release,
      });
    },
    impact(from, fighter, move, damage, absorbed, healed, shielded, startedAt = performance.now()) {
      const x = positions.current[1 - from];
      const shot = shots.current.find((s) => s.move === move && s.from === from && s.contactX === undefined);
      if (shot) shot.contactX = x;
      const ultimate = move.kind === 'ultimate';
      const shake = ultimate || ['quake', 'beast-charge', 'meteor'].includes(move.fx) || move.accent === 'quake';
      impacts.current.push({ from, fighter, kind: move.kind, t0: startedAt, tx: x, ultimate, shake, color: FIGHTERS[fighter].color, damage, absorbed, healed, shielded });
    },
    reset() {
      shots.current = [];
      impacts.current = [];
      positions.current = [...SIDE_X];
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const frame = (time: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const W = rect.width || LW;
      const H = rect.height || 430;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const scale = W / LW;
      const lh = H / scale;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

      const gy = lh * 0.94;
      const fh = Math.min(STANDARD_BODY_HEIGHT / scale, lh * 0.43, (gy - 24) / MAX_POSE_REACH);
      // เกมต้องเห็นท่าและเอฟเฟกต์เสมอ (เครื่อง Windows ที่ปิดแอนิเมชันจะรายงาน reduced motion); ตั้งค่านี้ปิดแค่จอสั่น
      const calm = motion.matches;
      const env: Env = { ctx, lw: LW, lh, budget: { left: 80 } };
      const { background, fighters: who, streak: combo, shields: ward, onShake: shake } = latest.current;
      const now = performance.now();

      shots.current = shots.current.filter((s) => (now - s.t0) / SLOW[s.move.kind] < SHOT_LIFE);
      impacts.current = impacts.current.filter((hit) => (now - hit.t0) / SLOW[hit.kind] < 800);

      const body = SIDES.map((side) => {
        const dir = side === 0 ? 1 : -1;
        const height = fh * FIGHTER_FRAMING[who[side]].stature;
        return { x: SIDE_X[side], dir, height, midY: gy - height * 0.55, flash: 0, dash: 0, pose: 'idle' as FighterPose };
      });
      const cutIns: [AttackShot?, AttackShot?] = [];
      let shade = 0;
      for (const shot of shots.current) {
        const age = (now - shot.t0) / SLOW[shot.move.kind];
        const opacity = attackOpacity(age, shot.release, shot.move.kind);
        const windup = clamp01(age / 90) * (1 - clamp01((age - shot.release) / 35));
        shade = Math.max(shade, FX_STYLE[shot.move.kind].shade * Math.max(opacity, windup));
        if (age < 0 || age >= IMPACT_MS + RETURN_MS) continue;
        const actor = body[shot.from];
        if (shot.melee) {
          const approach = ease(clamp01((age - 65) / (shot.release + 45 - 65)));
          const retreat = ease(clamp01((age - IMPACT_MS) / RETURN_MS));
          actor.dash = Math.max(actor.dash, approach * (1 - retreat));
        }
        if (shot.move.kind === 'ultimate' && age < CUT_IN_MS) cutIns[shot.from] = shot;
        if (age < IMPACT_MS + 140) {
          actor.pose = shot.move.kind === 'basic'
            ? (age < shot.release ? 'idle' : 'attack')
            : (shot.melee && age >= shot.release ? 'attack' : 'skill');
        }
      }
      for (const side of SIDES) {
        const actor = body[side];
        const reach = Math.max(120, Math.max(actor.height, body[1 - side].height) * 0.42);
        const gap = SIDE_X[1] - SIDE_X[0] - reach;
        // When both fighters dash, split the approach so they meet without crossing.
        actor.x += actor.dir * gap * actor.dash / (1 + body[1 - side].dash);
      }
      const recentHits: [ArenaImpact?, ArenaImpact?] = [];
      for (const hit of impacts.current) {
        const age = (now - hit.t0) / SLOW[hit.kind];
        if (age < 0) continue;
        if (hit.shake) {
          hit.shake = false;
          if (!calm) shake();
        }
        if (age < HURT_MS) recentHits[1 - hit.from] = hit;
      }
      for (const side of SIDES) {
        const hit = recentHits[side];
        if (!hit) continue;
        const age = (now - hit.t0) / SLOW[hit.kind];
        const defender = body[side];
        const recoil = Math.min(clamp01(age / 45), 1 - ease(clamp01((age - 45) / (HURT_MS - 45))));
        const distance = hit.ultimate ? 108 : 64;
        defender.x -= defender.dir * distance * recoil;
        defender.flash = Math.max(defender.flash, 1 - clamp01(age / 100));
        defender.pose = 'hurt';
      }
      positions.current = body.map(({ x }) => x);

      ctx.globalCompositeOperation = 'source-over';
      const backdrop = loadedFightBackground(background);
      if (backdrop) drawBackground(ctx, backdrop, lh);
      else drawSky(ctx, lh, gy, time);
      if (shade > 0) {
        ctx.fillStyle = `rgba(5, 2, 14, ${shade})`;
        ctx.fillRect(0, 0, LW, lh);
      }

      for (const { x, height } of body) drawFootShadow(ctx, x, gy, height);
      for (const i of SIDES) {
        const { x, height, midY, pose, flash } = body[i];
        drawFighter(ctx, who[i], x, gy, fh, time, i === 1, pose, flash);
        if (ward[i] > 0) drawWard(ctx, x, midY, height, ward[i], '#a8dcff');
      }

      const split = Boolean(cutIns[0] && cutIns[1]);
      for (const cutIn of cutIns) {
        if (cutIn) drawUltimateCutIn(ctx, cutIn, (now - cutIn.t0) / SLOW.ultimate, lh, time, split);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const s of shots.current) {
        const age = (now - s.t0) / SLOW[s.move.kind];
        const phase = age - s.release;
        // จุดปล่อยท่าอยู่ที่อาวุธของผู้โจมตี (พลิกซ้ายขวาตามด้านที่หัน)
        const { x: bx, dir, height } = body[s.from];
        const target = body[1 - s.from];
        const k = height / 100;
        const stormBasic = s.fighter === 'storm-automaton' && s.move.kind === 'basic';
        // The regular pulse is fired from the forearm cannon at the front of the attack pose.
        const [ax, ay] = stormBasic ? [39, -52] : FIGHTER_ANCHOR[s.fighter] ?? [20, -58];
        const geo = {
          ox: bx + ax * dir * k,
          oy: gy + ay * k,
          bx, my: target.midY, ground: gy,
        };
        if (phase < 0) {
          if (s.move.kind === 'skill') drawSkillWindup(ctx, geo, age / s.release, s.color);
          continue;
        }
        const shot = { ...s, tx: s.contactX ?? target.x };
        // Existing painters use IMPACT_MS as their contact point. Compress only their flight phase.
        const effectAge = age < IMPACT_MS ? phase * IMPACT_MS / (IMPACT_MS - s.release) : age;
        const progress = clamp01(effectAge / IMPACT_MS);
        const ultimate = s.move.kind === 'ultimate';
        const size = Math.min(LW * 0.95, lh * FX_STYLE[s.move.kind].size);
        let artX = ultimate ? LW / 2 : geo.ox + (shot.tx - geo.ox) * progress;
        let artY = ultimate ? lh / 2 : geo.oy + (geo.my - geo.oy) * progress;
        let artAngle = 0;
        let artWidth = size;
        let artHeight = size;
        if (stormBasic) {
          const forward = Math.max(0, (shot.tx - geo.ox) * dir);
          const rise = geo.my - geo.oy;
          const distance = Math.hypot(forward, rise);
          artAngle = Math.atan2(rise, forward);
          artWidth = Math.min(size * 0.7, distance);
          artHeight = size * 0.46;
          const center = distance ? (artWidth / 2 + (distance - artWidth) * progress) / distance : 0;
          artX = geo.ox + dir * forward * center;
          artY = geo.oy + rise * center;
        } else if (ultimate && (s.fighter === 'solar-dragon-knight' || s.fighter === 'lunar-dragon-mage')) {
          // Both breath tiles start near their left edge. Pin that end to the mouth.
          const forward = Math.max(0, (shot.tx - geo.ox) * dir);
          const drop = geo.my - geo.oy;
          artAngle = Math.atan2(drop, forward);
          artWidth = Math.hypot(forward, drop) / 0.84;
          artHeight = size * 0.58;
          artX = geo.ox + dir * forward / 2;
          artY = geo.oy + drop / 2;
        } else if (ultimate && s.fighter === 'forge-automaton') {
          // The foreground edge of the cracked floor sits 0.28 tile heights below its center.
          artY = gy - size * 0.28;
        } else if (ultimate && s.fighter === 'storm-automaton') {
          // The bolt runs down toward the target. The renderer mirrors the angle with the sprite.
          artAngle = Math.PI / 4;
          const boltReach = Math.cos(artAngle) * size * 0.43;
          artX = shot.tx - dir * boltReach;
          artY = geo.my - boltReach;
        }
        const alpha = attackOpacity(age, s.release, s.move.kind);
        if (drawFightFxArt(ctx, s.fighter, s.move.kind, artX, artY, artWidth, artHeight, dir, alpha, artAngle)) continue;

        if (s.move.kind === 'basic') {
          drawBasicAttackDetails(env, shot, effectAge, geo, s.fighter, s.melee);
        } else if (s.move.kind !== 'skill' || !drawSignatureSkill(env, shot, effectAge, geo, s.fighter)) {
          if (['slash', 'lightning', 'arrow-rain', 'meteor'].includes(s.fx)) {
            drawShot(env, shot, effectAge, geo);
          } else {
            for (let beat = 0; beat < s.hits && effectAge >= beat * HIT_SPACING_MS; beat++) {
              drawShot(env, shot, effectAge - beat * HIT_SPACING_MS, { ...geo, my: geo.my + beat * 20 });
            }
          }
          if (s.move.accent) drawShot(env, { ...shot, fx: s.move.accent, hits: 1 }, effectAge, geo);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const hit of impacts.current) {
        const age = (now - hit.t0) / SLOW[hit.kind];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const y = body[1 - hit.from].midY;
        const size = Math.min(LW * 0.55, lh * (hit.ultimate ? 0.96 : 0.73));
        const alpha = (hit.ultimate ? 0.78 : 0.9) * (1 - ease(clamp01((age - 45) / 330)));
        if (!drawFightFxArt(ctx, hit.fighter, 'impact', hit.tx, y, size, size, body[hit.from].dir, alpha)) {
          if (hit.ultimate) drawUltimateBlast(env, hit.tx, y, age, hit.color);
          drawImpact(env, hit.tx, y, age, hit.absorbed ? '#a8dcff' : hit.color);
        }
        ctx.globalCompositeOperation = 'source-over';
        drawDamage(env, hit, age, y, body[hit.from].x);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // ชื่อท่าเหนือหัวคนใช้ ค้างจนกระทบ (ท่าล่าสุดของแต่ละฝั่งเท่านั้น)
      const named = [false, false];
      for (const i of SIDES) {
        const s = shots.current.filter((shot) => shot.from === i).pop();
        if (!s || s.move.kind === 'basic') continue;
        const age = (now - s.t0) / SLOW[s.move.kind];
        // ช่วง cut-in ของท่าไม้ตายมีชื่อท่าอยู่แล้ว
        if (age > IMPACT_MS + 200 || (s.move.kind === 'ultimate' && age < CUT_IN_MS)) continue;
        named[i] = true;
        ctx.font = 'bold 40px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#10061d';
        ctx.fillStyle = '#fff5ff';
        const { x, height, pose } = body[i];
        const top = Math.min(fighterPoseBounds(who[i], pose, height).y, -height * 1.08);
        const y = Math.max(46, gy + top - 34);
        ctx.strokeText(s.move.name, x, y, 510);
        ctx.fillText(s.move.name, x, y, 510);
      }

      for (const i of SIDES) {
        const bonus = comboBonus(combo[i]);
        if (combo[i] < 2 || named[i]) continue; // ชื่อท่าใช้ที่เดียวกับคอมโบ
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#ffd34d';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffd34d';
        const { x, height, pose } = body[i];
        const top = Math.min(fighterPoseBounds(who[i], pose, height).y, -height * 1.08);
        ctx.fillText(`คอมโบ ${combo[i]}${bonus ? ` +${bonus}` : ''}`, x, Math.max(34, gy + top - 20));
        ctx.shadowBlur = 0;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="fight-canvas" role="img" aria-label="สนามศึก" />;
});
