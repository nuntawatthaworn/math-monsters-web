import { drawElementalFinale, FINALE_AFTER_IMPACT, FINALE_ATLAS } from '../../engine/elementalFinale';
import React, { useEffect, useRef } from 'react';
import { getMonster } from '../../../shared/monsters';
import type { AttackMotionStyle } from '../../../shared/skills';
import {
  applyActionOverlay,
  BATTLE_SKILL_VISUAL_SCALE,
  computeIdlePose,
  drawElementalSkill,
  drawMonsterSprite,
  FORM_DISPLAY_SCALE,
  getCachedImage,
  getReadySpriteSheet,
  skillImpactTime,
  spawnElementalParticles,
  updateAndDrawParticles,
  type MonsterActionKind,
  type Particle,
  type SkillEffect,
} from '../../engine/monsterEngine';
import { soundManager } from '../../engine/soundManager';
import { drawArenaCrowd } from '../../engine/arenaCrowd';
import { shouldFlipBattleSprite } from '../../engine/battleSpriteFacing';
import {
  drawEvolutionEnergy,
  evolutionCoverAmount,
  EVOLUTION_AURA_SRC,
  EVOLUTION_DURATION,
  EVOLUTION_REVEAL_AT,
} from '../../engine/skillPresentation';

export type DuelSide = 'left' | 'right';
type Action = { kind: MonsterActionKind; startedAt: number; motion?: AttackMotionStyle } | null;
type Evolution = { to: number; startedAt: number };

export interface DuelView {
  left: { monster: string; form: number };
  right: { monster: string; form: number };
  /** -1..1 — where the clash point sits; +1 means it reached the right fighter */
  push: number;
  /** one entry per correct answer; the canvas fires a skill for each new id */
  shots: { id: number; side: DuelSide }[];
  winner: DuelSide | 'draw' | null;
}

const W = 900;
const H = 500;
const FOOT_Y = 370;
const BEAM_Y = FOOT_Y + 50; // below the fighters' feet, near the front edge of the stage
const SIDES: DuelSide[] = ['left', 'right'];
const SKILL_WINDUP = 0.24;
const SKILL_FLIGHT = 1.2;

export const DuelArenaCanvas: React.FC<{
  view: DuelView;
  onFinish?: (winner: NonNullable<DuelView['winner']>) => void;
}> = ({ view, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const particlesRef = useRef<Particle[]>([]);

  const { left, right } = view;
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const makeFighter = (side: DuelSide, mon: ReturnType<typeof getMonster>, form: number) => {
      const skill = mon.skills[form];
      const size = 225 * FORM_DISPLAY_SCALE[form];
      // Leave room behind each fighter for the widest final-form wings and tails.
      const x = side === 'left' ? W * 0.21 : W * 0.79;
      return {
        side, mon, form, skill, size, x,
        launchX: side === 'left' ? x + size * 0.4 : x - size * 0.4,
        launchY: FOOT_Y - (skill.motion === 'stomp' ? 27 : 140 * FORM_DISPLAY_SCALE[form]),
        // where an incoming skill lands on this fighter: the front of its body, at chest height
        hitX: side === 'left' ? x + size * 0.12 : x - size * 0.12,
        hitY: FOOT_Y - 110 * FORM_DISPLAY_SCALE[form],
        motion: (skill.motion === 'jelly' || skill.motion === 'stomp' ? skill.motion : 'cast') as AttackMotionStyle,
        img: getCachedImage(mon.sprites[form]),
        flip: shouldFlipBattleSprite(mon.id, form, side === 'left' ? 'right' : 'left'),
      };
    };
    const fighters = {
      left: makeFighter('left', getMonster(left.monster), viewRef.current.left.form),
      right: makeFighter('right', getMonster(right.monster), viewRef.current.right.form),
    };
    type Fighter = ReturnType<typeof makeFighter>;
    for (const { mon } of Object.values(fighters)) {
      mon.sprites.forEach((src, form) => {
        getCachedImage(src);
        getReadySpriteSheet(mon.id, form);
      });
    }
    const evolutionAtlas = getCachedImage(EVOLUTION_AURA_SRC);
    const evolutions: Record<DuelSide, Evolution | null> = { left: null, right: null };

    const actions: Record<DuelSide, Action> = { left: null, right: null };
    type Projectile = { effect: SkillEffect; from: Fighter; to: Fighter; landed: boolean };
    const projectiles: Projectile[] = [];
    let seenShot = viewRef.current.shots.at(-1)?.id ?? 0;
    let finished = false;
    let resultAt: number | null = null;
    let decidingShot: Projectile | undefined;
    let pos = viewRef.current.push;
    let sparkAcc = 0;
    let ambientAcc = 0;
    let last = performance.now() / 1000;
    let raf = 0;

    const beam = (x0: number, x1: number, f: Fighter, now: number) => {
      const width = BATTLE_SKILL_VISUAL_SCALE * (16 + 5 * Math.sin(now * 14 + (f.side === 'left' ? 0 : 2)));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, f.skill.primary);
      g.addColorStop(1, f.skill.secondary);
      ctx.strokeStyle = g;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = width * 1.9;
      ctx.beginPath(); ctx.moveTo(x0, BEAM_Y); ctx.lineTo(x1, BEAM_Y); ctx.stroke();
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = width * 0.55;
      ctx.strokeStyle = '#fff8db';
      ctx.stroke();
      ctx.restore();
    };

    const launch = (f: Fighter, t: Fighter, now: number) => {
      actions[f.side] = { kind: 'attack', startedAt: now, motion: f.motion };
      const effect: SkillEffect = {
        element: f.mon.element, skill: f.skill, startX: f.launchX, startY: f.launchY,
        // Stomp skills travel along the floor.
        targetX: t.hitX, targetY: f.motion === 'stomp' ? FOOT_Y - 27 : t.hitY,
        startedAt: now + SKILL_WINDUP, duration: SKILL_FLIGHT,
        fireballRadius: f.mon.profiles[f.form].fireballRadius,
        visualScale: BATTLE_SKILL_VISUAL_SCALE,
      };
      const projectile = { effect, from: f, to: t, landed: false };
      projectiles.push(projectile);
      soundManager.playAttack(f.skill.sfx, f.skill.tier, f.side === 'left' ? -0.55 : 0.55, SKILL_WINDUP);
      spawnElementalParticles(particlesRef.current, f.mon.element, f.launchX, f.launchY, 29, 12, true, f.skill);
      return projectile;
    };

    const finaleAtlas = getCachedImage(FINALE_ATLAS);
    const render = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - last));
      last = now;
      const v = viewRef.current;
      for (const side of SIDES) {
        const { mon, form } = fighters[side];
        const targetForm = v[side].form;
        const evolution = evolutions[side];
        if (targetForm !== (evolution?.to ?? form)) {
          evolutions[side] = { to: targetForm, startedAt: now };
          soundManager.playEvolve(mon.skills[targetForm].tier);
        } else if (evolution) {
          const elapsed = now - evolution.startedAt;
          if (elapsed >= EVOLUTION_REVEAL_AT && form !== evolution.to) {
            fighters[side] = makeFighter(side, mon, evolution.to);
          }
          if (elapsed >= EVOLUTION_DURATION) evolutions[side] = null;
        }
      }
      const { left: L, right: R } = fighters;
      const half = (R.launchX - L.launchX) / 2;
      const midX = (L.launchX + R.launchX) / 2;
      pos += (v.push - pos) * Math.min(1, dt * 6);
      const cx = midX + pos * half;

      for (const shot of v.shots) {
        if (shot.id <= seenShot) continue;
        seenShot = shot.id;
        const f = shot.side === 'left' ? L : R;
        const t = f.side === 'left' ? R : L;
        launch(f, t, now);
      }

      const winner = v.winner;
      if (winner && winner !== 'draw' && !decidingShot) {
        const winningFighter = fighters[winner];
        const losingFighter = winner === 'left' ? R : L;
        // A timed match can end with no winning projectile in flight.
        decidingShot = projectiles.filter((shot) => !shot.landed && shot.from.side === winner).at(-1)
          ?? launch(winningFighter, losingFighter, now);
      }

      for (const shot of projectiles) {
        if (shot.landed || now < skillImpactTime(shot.effect)) continue;
        shot.landed = true;
        const busy = actions[shot.to.side];
        if (!finished && (!busy || busy.kind === 'hit')) actions[shot.to.side] = { kind: 'hit', startedAt: now };
        soundManager.playImpact(shot === decidingShot ? 1.2 : 0.7);
        spawnElementalParticles(
          particlesRef.current, shot.from.mon.element, shot.effect.targetX, shot.effect.targetY,
          shot === decidingShot ? 52 : 32, shot === decidingShot ? 24 : 14, true, shot.from.skill,
        );
      }

      const readyToFinish = winner === 'draw' ? projectiles.every((shot) => shot.landed) : decidingShot?.landed;
      if (winner && !finished && readyToFinish) {
        finished = true;
        if (winner === 'draw') {
          soundManager.playImpact(1.2);
          actions.left = actions.right = { kind: 'cheer', startedAt: now };
        } else {
          const loser = winner === 'left' ? 'right' : 'left';
          actions[winner] = { kind: 'victory', startedAt: now };
          actions[loser] = { kind: 'defeat', startedAt: now };
        }
        resultAt = now + (winner === 'draw' ? 0 : FINALE_AFTER_IMPACT);
      }
      if (winner && resultAt !== null && now >= resultAt) {
        resultAt = null;
        onFinish?.(winner);
      }
      for (const side of SIDES) {
        const a = actions[side];
        if (a?.kind === 'attack' && now - a.startedAt > 0.9) actions[side] = null;
        if (a?.kind === 'hit' && now - a.startedAt > 0.5) actions[side] = null;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#19152a'); bg.addColorStop(0.58, '#49324a'); bg.addColorStop(1, '#181528');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      drawArenaCrowd(ctx, W, now, true);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(0, 0, W, H);

      const floor = ctx.createLinearGradient(0, FOOT_Y - 90, 0, H);
      floor.addColorStop(0, '#334155'); floor.addColorStop(1, '#0f172a');
      ctx.fillStyle = floor;
      ctx.beginPath();
      ctx.ellipse(W / 2, FOOT_Y + 10, W * 0.48, 96, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();

      const finale = decidingShot?.effect;
      if (finale) drawElementalFinale(ctx, finaleAtlas, finale, now, W, H);

      if (!finished) {
        beam(L.launchX, cx, L, now);
        beam(R.launchX, cx, R, now);
        const glow = ctx.createRadialGradient(cx, BEAM_Y, 0, cx, BEAM_Y, BATTLE_SKILL_VISUAL_SCALE * (55 + 8 * Math.sin(now * 18)));
        glow.addColorStop(0, 'rgba(255,255,255,0.95)');
        glow.addColorStop(0.4, 'rgba(255,230,150,0.45)');
        glow.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - 70, BEAM_Y - 70, 140, 140);
        sparkAcc += dt;
        if (sparkAcc > 0.07) {
          sparkAcc = 0;
          spawnElementalParticles(particlesRef.current, L.mon.element, cx, BEAM_Y, 26, 1, false, L.skill);
          spawnElementalParticles(particlesRef.current, R.mon.element, cx, BEAM_Y, 26, 1, false, R.skill);
        }
      }

      ambientAcc += dt;
      if (ambientAcc > 0.18) {
        ambientAcc = 0;
        for (const side of SIDES) {
          const f = fighters[side];
          if (!evolutions[side]) spawnElementalParticles(particlesRef.current, f.mon.element, f.x, FOOT_Y - 80, 75, 1, false, f.skill);
        }
      }

      for (const side of SIDES) {
        const f = fighters[side];
        const evolution = finished ? null : evolutions[side];
        const elapsed = evolution ? now - evolution.startedAt : 0;
        const targetForm = evolution?.to ?? f.form;
        const evolutionSize = 225 * FORM_DISPLAY_SCALE[targetForm];
        const nextSkill = f.mon.skills[targetForm];
        if (evolution) {
          drawEvolutionEnergy(ctx, f.x, FOOT_Y, evolutionSize, elapsed, f.mon.element, nextSkill, false, evolutionAtlas);
        }
        const profile = f.mon.profiles[f.form];
        const sheet = getReadySpriteSheet(f.mon.id, f.form);
        const idle = computeIdlePose(profile.move, (now + (f.side === 'left' ? 0 : 1.3)) * profile.speed, profile.amp, f.form, Boolean(sheet));
        const action = evolution ? { kind: 'evolve' as const, startedAt: evolution.startedAt } : actions[side];
        const { pose } = applyActionOverlay(idle, action, now, f.form);
        if (evolution) pose.alpha *= 1 - evolutionCoverAmount(elapsed);
        const out = f.side === 'left'
          ? pose
          : { ...pose, dx: -pose.dx, rot: -pose.rot };
        if (action?.kind === 'attack') out.dx = 0;
        drawMonsterSprite(ctx, f.img, profile, f.mon.element, f.x, FOOT_Y, f.size, out, f.flip, now, true, sheet);
        if (evolution) {
          drawEvolutionEnergy(ctx, f.x, FOOT_Y, evolutionSize, elapsed, f.mon.element, nextSkill, true, evolutionAtlas);
        }
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        if (drawElementalSkill(ctx, projectiles[i].effect, now)) projectiles.splice(i, 1);
      }
      updateAndDrawParticles(ctx, particlesRef.current, dt);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [left.monster, right.monster, onFinish]);

  return <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 16 }} />;
};
