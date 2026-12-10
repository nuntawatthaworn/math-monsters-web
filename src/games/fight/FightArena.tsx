import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawBasicAttackDetails } from './basicAttackEffects';
import { drawFightFxArt, drawFighter, FIGHTER_ANCHOR, preloadFightArt, type FighterPose } from './fighterArt';
import { drawDamage, drawImpact, drawShot, drawSkillWindup, drawUltimateBlast, drawWard, SHOT_LIFE, type Env, type Impact, type Shot } from './fightEffects';
import { FIGHTERS, HIT_SPACING_MS, IMPACT_MS, type FighterId } from './fightConfig';
import { comboBonus, type Move, type Side } from './fightRules';
import { drawSignatureSkill } from './signatureSkillEffects';
import { SKILLS } from './skills';

export type FightArenaHandle = {
  play: (from: Side, fighter: FighterId, move: Move) => void;
  impact: (from: Side, fighter: FighterId, move: Move, damage: number, absorbed: number, healed: number, shielded: number) => void;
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
const SIDE_X = [330, 950] as const;
const SIDES = [0, 1] as const;
const RETURN_MS = 320;
const HURT_MS = 280;
const CUT_IN_MS = 370;
const STARS = Array.from({ length: 70 }, (_, i) => ({ fx: (i * 0.618034) % 1, fy: (i * 0.381966) % 1, phase: i }));

type AttackShot = Shot & { fighter: FighterId; move: Move; melee: boolean; release: number; contact?: { x: number; dy: number } };
type ArenaImpact = Impact & { fighter: FighterId; ultimate: boolean; shake: boolean; dy: number };

const clamp01 = (p: number) => Math.min(1, Math.max(0, p));
const ease = (p: number) => p * p * (3 - 2 * p);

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
  drawFighter(ctx, shot.fighter, portraitX, lh * 0.03 + portraitHeight, portraitHeight, now, dir < 0, 'skill');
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

function drawBackground(ctx: CanvasRenderingContext2D, img: HTMLImageElement, lh: number, gy: number) {
  const scale = Math.max(LW / img.naturalWidth, lh / img.naturalHeight);
  const width = img.naturalWidth * scale;
  const height = img.naturalHeight * scale;
  // Anchor the artwork's floor at the same height as the fighters when cropping.
  ctx.drawImage(img, (LW - width) / 2, (lh - height) * (gy / lh), width, height);
  ctx.fillStyle = 'rgba(5, 3, 13, 0.22)';
  ctx.fillRect(0, 0, LW, lh);
}

export const FightArena = forwardRef<FightArenaHandle, Props>(function FightArena({ background, fighters, streak, shields, onShake }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundImage = useRef<HTMLImageElement | null>(null);
  const latest = useRef({ fighters, streak, shields, onShake });
  latest.current = { fighters, streak, shields, onShake };
  const shots = useRef<AttackShot[]>([]);
  const impacts = useRef<ArenaImpact[]>([]);
  const positions = useRef(SIDE_X.map((x) => ({ x, dy: 0 })));
  const [left, right] = fighters;

  useEffect(() => {
    const img = new Image();
    img.src = `/assets/fight-bg/bg${background}.jpg`;
    backgroundImage.current = img;
    return () => { backgroundImage.current = null; };
  }, [background]);

  useEffect(() => {
    preloadFightArt(left);
    preloadFightArt(right);
  }, [left, right]);

  useImperativeHandle(ref, () => ({
    play(from, fighter, move) {
      const melee = move.kind === 'basic' && (move.fx === 'slash' || fighter === 'wolf-of-night');
      const release = move.kind === 'ultimate' ? CUT_IN_MS : move.kind === 'skill' ? 210 : melee ? 310 : 105;
      shots.current.push({
        fx: move.fx, from, t0: performance.now(), tx: SIDE_X[1 - from],
        color: FIGHTERS[fighter].color, hits: move.beats ?? 1, fighter, move, melee, release,
      });
    },
    impact(from, fighter, move, damage, absorbed, healed, shielded) {
      const { x, dy } = positions.current[1 - from];
      const shot = shots.current.find((s) => s.move === move && s.from === from);
      if (shot) shot.contact = { x, dy };
      const ultimate = move.kind === 'ultimate';
      const shake = ultimate || ['quake', 'beast-charge', 'meteor'].includes(move.fx) || move.accent === 'quake';
      impacts.current.push({ from, fighter, t0: performance.now(), tx: x, dy, ultimate, shake, color: FIGHTERS[fighter].color, damage, absorbed, healed, shielded });
    },
    reset() {
      shots.current = [];
      impacts.current = [];
      positions.current = SIDE_X.map((x) => ({ x, dy: 0 }));
      latest.current.fighters.forEach(preloadFightArt);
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
      const lh = H / scale; // ความสูงตรรกะ: 430px บนจอกว้าง, สูงขึ้นบนมือถือ
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

      const gy = lh * 0.86;
      const fh = Math.min(lh * 0.55, 450);
      const my = gy - fh * 0.55;
      // เกมต้องเห็นท่าและเอฟเฟกต์เสมอ (เครื่อง Windows ที่ปิดแอนิเมชันจะรายงาน reduced motion); ตั้งค่านี้ปิดแค่จอสั่น
      const calm = motion.matches;
      const env: Env = { ctx, lw: LW, lh, budget: { left: 80 } };
      const { fighters: who, streak: combo, shields: ward, onShake: shake } = latest.current;
      const now = performance.now();

      shots.current = shots.current.filter((s) => now - s.t0 < SHOT_LIFE);
      impacts.current = impacts.current.filter((hit) => now - hit.t0 < 800);

      const body = SIDES.map((side) => {
        const dir = side === 0 ? 1 : -1;
        const rhythm = time / 250 + side * Math.PI;
        return { x: SIDE_X[side], dy: 0, dir, rhythm, tilt: 0, flash: 0, activity: 0, dash: 0, pose: 'idle' as FighterPose };
      });
      const cutIns: [AttackShot?, AttackShot?] = [];
      for (const shot of shots.current) {
        const age = now - shot.t0;
        if (age < 0 || age >= IMPACT_MS + RETURN_MS) continue;
        const actor = body[shot.from];
        const activity = Math.min(clamp01(age / 70), 1 - ease(clamp01((age - IMPACT_MS) / RETURN_MS)));
        actor.activity = Math.max(actor.activity, activity);
        if (shot.melee) {
          const approach = ease(clamp01((age - 65) / (shot.release + 45 - 65)));
          const retreat = ease(clamp01((age - IMPACT_MS) / RETURN_MS));
          actor.dash = Math.max(actor.dash, approach * (1 - retreat));
        }
        if (shot.move.kind === 'ultimate' && age < CUT_IN_MS) cutIns[shot.from] = shot;
        actor.pose = age < shot.release ? (shot.move.kind === 'basic' ? 'idle' : 'skill') : 'attack';
        if (age >= IMPACT_MS + 140) actor.pose = 'idle';
        const lean = age < shot.release ? (shot.melee ? 0.12 : -0.09) : 0.1;
        actor.tilt = actor.dir * lean * activity;
        actor.dy = shot.move.kind === 'skill' && SKILLS[shot.fighter].pose === 'leap'
          ? -38 * Math.sin(Math.PI * clamp01((age - shot.release) / (IMPACT_MS - shot.release))) : 0;
      }
      for (const side of SIDES) {
        const actor = body[side];
        const idle = 1 - actor.activity;
        const gap = (SIDE_X[1] - SIDE_X[0]) - Math.max(120, fh * 0.42);
        // When both fighters dash, split the approach so they meet without crossing.
        actor.x += actor.dir * gap * actor.dash / (1 + body[1 - side].dash);
        actor.x += idle * Math.sin(actor.rhythm * 0.55) * 19;
        actor.dy -= idle * Math.abs(Math.sin(actor.rhythm)) * 9;
        actor.dy -= actor.dash * Math.abs(Math.sin(time / 32)) * 15;
        actor.tilt += idle * Math.sin(actor.rhythm * 0.55) * 0.045;
      }
      const recentHits: [ArenaImpact?, ArenaImpact?] = [];
      for (const hit of impacts.current) {
        const age = now - hit.t0;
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
        const age = now - hit.t0;
        const defender = body[side];
        const recoil = Math.min(clamp01(age / 45), 1 - ease(clamp01((age - 45) / (HURT_MS - 45))));
        const distance = hit.ultimate ? 108 : 64;
        defender.x -= defender.dir * distance * recoil;
        defender.dy -= recoil * distance * 0.38;
        defender.tilt -= defender.dir * recoil * 0.24;
        defender.flash = Math.max(defender.flash, 1 - clamp01(age / 100));
        defender.pose = 'hurt';
      }
      positions.current = body.map(({ x, dy }) => ({ x, dy }));

      ctx.globalCompositeOperation = 'source-over';
      const backdrop = backgroundImage.current;
      if (backdrop?.complete && backdrop.naturalWidth > 0) drawBackground(ctx, backdrop, lh, gy);
      else drawSky(ctx, lh, gy, time);

      for (const i of SIDES) {
        const { x, dy, tilt, pose, flash } = body[i];
        ctx.save();
        ctx.translate(x, gy + dy);
        ctx.rotate(tilt);
        drawFighter(ctx, who[i], 0, 0, fh, time, i === 1, pose, flash);
        ctx.restore();
        if (ward[i] > 0) drawWard(ctx, x, my + dy, fh, ward[i], '#a8dcff');
      }

      const split = Boolean(cutIns[0] && cutIns[1]);
      for (const cutIn of cutIns) {
        if (cutIn) drawUltimateCutIn(ctx, cutIn, now - cutIn.t0, lh, time, split);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const s of shots.current) {
        const age = now - s.t0;
        const phase = age - s.release;
        // จุดปล่อยท่าอยู่ที่อาวุธของผู้โจมตี (พลิกซ้ายขวาตามด้านที่หัน)
        const { x: bx, dy: lift, dir, tilt: angle } = body[s.from];
        const target = s.contact ?? positions.current[1 - s.from];
        const k = fh / 100;
        const [ax, ay] = FIGHTER_ANCHOR[s.fighter] ?? [20, -58];
        const dx = ax * dir * k;
        const dy = ay * k;
        const geo = {
          ox: bx + dx * Math.cos(angle) - dy * Math.sin(angle),
          oy: gy + lift + dx * Math.sin(angle) + dy * Math.cos(angle),
          bx, my: my + target.dy, ground: gy,
        };
        if (phase < 0) {
          if (s.move.kind === 'skill') drawSkillWindup(ctx, geo, age / s.release, s.color);
          continue;
        }
        const shot = { ...s, tx: target.x };
        // Existing painters use IMPACT_MS as their contact point. Compress only their flight phase.
        const effectAge = age < IMPACT_MS ? phase * IMPACT_MS / (IMPACT_MS - s.release) : age;
        const progress = clamp01(effectAge / IMPACT_MS);
        const ultimate = s.move.kind === 'ultimate';
        const artHeight = ultimate ? lh * 0.98 : Math.min(LW * 0.55, lh * (s.move.kind === 'basic' ? 0.61 : 0.8));
        const artWidth = ultimate ? Math.min(LW * 0.92, artHeight * 2.2) : artHeight;
        const artX = ultimate ? LW / 2 : geo.ox + (shot.tx - geo.ox) * progress;
        const artY = ultimate ? lh / 2 : geo.oy + (geo.my - geo.oy) * progress;
        const tail = ultimate ? 250 : 130;
        const alpha = clamp01(phase / 50) * (1 - clamp01((age - IMPACT_MS) / tail));
        if (drawFightFxArt(ctx, s.fighter, s.move.kind, artX, artY, artWidth, artHeight, dir, alpha)) continue;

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
        const age = now - hit.t0;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const y = my + hit.dy;
        const size = Math.min(LW * 0.55, lh * (hit.ultimate ? 0.85 : 0.65));
        const alpha = (hit.ultimate ? 0.65 : 1) * (1 - clamp01(age / 300));
        if (!drawFightFxArt(ctx, hit.fighter, 'impact', hit.tx, y, size, size, body[hit.from].dir, alpha)) {
          if (hit.ultimate) drawUltimateBlast(env, hit.tx, y, age, hit.color);
          drawImpact(env, hit.tx, y, age, hit.absorbed ? '#a8dcff' : hit.color);
        }
        drawDamage(env, hit, age, y, body[hit.from].x);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      for (const i of SIDES) {
        const bonus = comboBonus(combo[i]);
        if (combo[i] < 2) continue;
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#ffd34d';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffd34d';
        ctx.fillText(`คอมโบ ${combo[i]}${bonus ? ` +${bonus}` : ''}`, body[i].x, gy - fh - 30);
        ctx.shadowBlur = 0;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} className="fight-canvas" role="img" aria-label="สนามศึก" />;
});
