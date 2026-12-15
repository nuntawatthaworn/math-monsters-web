import { drawElementalFinale, FINALE_AFTER_IMPACT, FINALE_ATLAS } from '../engine/elementalFinale';
import React, { useEffect, useRef } from 'react';
import { getMonster } from '../../shared/monsters';
import type { BattleMatchInfo, StandingEntry } from '../../shared/types';
import type { AttackMotionStyle } from '../../shared/skills';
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
} from '../engine/monsterEngine';
import { soundManager } from '../engine/soundManager';
import { drawArenaCrowd } from '../engine/arenaCrowd';
import { shouldFlipBattleSprite } from '../engine/battleSpriteFacing';

const ATTACK_AT = 0.2;
const SKILL_RELEASE_AT = 0.45;
const IMPACT_AT = 1.8;
const FINISHER_FLIGHT = 1.25;

interface BattleArenaCanvasProps {
  leftFighter: StandingEntry;
  rightFighter: StandingEntry;
  match: BattleMatchInfo;
  /** Dev-only: override one side's fighter to test a different monster / form */
  devOverride?: { side: 'left' | 'right'; fighter: StandingEntry };
  /** Dev-only: force the arena into 'clash' stage so skills render continuously */
  devForceStage?: 'clash';
  /** Dev-only: pulse true to fire a one-shot skill effect from the selected fighter */
  devTestSkill?: boolean;
}

export const BattleArenaCanvas: React.FC<BattleArenaCanvasProps> = ({
  leftFighter,
  rightFighter,
  match,
  devOverride,
  devForceStage,
  devTestSkill,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const skillsRef = useRef<SkillEffect[]>([]);
  const stageStartRef = useRef<number>(performance.now() / 1000);
  const lastStageKeyRef = useRef<string>('');
  const stageEventsRef = useRef<{
    skills?: boolean;
    cue?: boolean;
    impact?: boolean;
    finisher?: SkillEffect;
    finishedAt?: number;
  }>({});

  const IS_DEV = import.meta.env.DEV;
  const W = 1200;
  const H = 560;

  // Dev overrides resolved at component scope so both effects can read them.
  const lf = devOverride?.side === 'left' ? devOverride.fighter : leftFighter;
  const rf = devOverride?.side === 'right' ? devOverride.fighter : rightFighter;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const stage = devForceStage ?? match.stage;

    const leftMon = getMonster(lf.monster);
    const rightMon = getMonster(rf.monster);
    const leftFlip = shouldFlipBattleSprite(leftMon.id, lf.form, 'right');
    const rightFlip = shouldFlipBattleSprite(rightMon.id, rf.form, 'left');
    const leftImg = getCachedImage(leftMon.sprites[lf.form]);
    const rightImg = getCachedImage(rightMon.sprites[rf.form]);
    const leftSkill = leftMon.skills[lf.form];
    const rightSkill = rightMon.skills[rf.form];
    const leftHomeX = W * 0.24;
    const rightHomeX = W * 0.76;
    const leftSize = 225 * FORM_DISPLAY_SCALE[lf.form];
    const rightSize = 225 * FORM_DISPLAY_SCALE[rf.form];
    const leftLaunchX = leftHomeX + leftSize * 0.4;
    const rightLaunchX = rightHomeX - rightSize * 0.4;

    let raf = 0;
    let lastTime = performance.now() / 1000;
    let ambientAcc = 0;

    const finaleAtlas = getCachedImage(FINALE_ATLAS);
    const render = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;
      // A server outro may arrive before this client has shown the winning impact.
      const effectiveStage =
        stage === 'outro'
          && lastStageKeyRef.current === `${match.matchIndex}-clash`
          && now < (stageEventsRef.current.finishedAt ?? Infinity) + FINALE_AFTER_IMPACT
          ? 'clash' : stage;
      const stageKey = `${match.matchIndex}-${effectiveStage}`;
      if (stageKey !== lastStageKeyRef.current) {
        lastStageKeyRef.current = stageKey;
        stageStartRef.current = now;
        stageEventsRef.current = {};
        skillsRef.current = [];
      }
      const stageT = now - stageStartRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let shakeX = 0;
      let shakeY = 0;
      if (effectiveStage === 'clash' && stageT >= IMPACT_AT && stageT < IMPACT_AT + 0.55) {
        const mag = 13 * (1 - (stageT - IMPACT_AT) / 0.55);
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }

      const backdrop = ctx.createLinearGradient(0, 0, 0, H);
      backdrop.addColorStop(0, '#19152a');
      backdrop.addColorStop(0.58, '#49324a');
      backdrop.addColorStop(1, '#181528');
      ctx.fillStyle = backdrop;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawArenaCrowd(ctx, W, now, effectiveStage !== 'intro');
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.fillRect(0, 0, W, H);

      // Arena spotlight beams
      ctx.save();
      const beamAlpha = 0.08 + 0.03 * Math.sin(now * 2.4);
      ctx.fillStyle = `rgba(250, 204, 21, ${beamAlpha})`;
      ctx.beginPath();
      ctx.moveTo(W * 0.15, 0);
      ctx.lineTo(W * 0.42, H * 0.85);
      ctx.lineTo(W * 0.05, H * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(W * 0.85, 0);
      ctx.lineTo(W * 0.95, H * 0.85);
      ctx.lineTo(W * 0.58, H * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Arena Battle Floor
      const floorGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
      floorGrad.addColorStop(0, '#334155');
      floorGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.84, W * 0.48, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.82, 110, 26, 0, 0, Math.PI * 2);
      ctx.stroke();

      let leftX = leftHomeX;
      let rightX = rightHomeX;
      const footY = H * 0.84;

      let leftAction: {
        kind: MonsterActionKind;
        startedAt: number;
        motion?: AttackMotionStyle;
      } | null = null;
      let rightAction: {
        kind: MonsterActionKind;
        startedAt: number;
        motion?: AttackMotionStyle;
      } | null = null;
      const leftWins = match.winnerId === lf.id;
      const stageEvents = stageEventsRef.current;
      const clashY = footY - (leftSkill.motion === 'stomp' && rightSkill.motion === 'stomp' ? 27 : 85);

      if (effectiveStage === 'intro') {
        if (!stageEvents.cue && stageT < 0.3) {
          stageEvents.cue = true;
          soundManager.playBattleReady();
        }
        leftAction = { kind: 'charge', startedAt: stageStartRef.current };
        rightAction = { kind: 'charge', startedAt: stageStartRef.current };
      } else if (effectiveStage === 'clash') {
        if (stageT < IMPACT_AT) {
          if (!stageEvents.cue && stageT >= SKILL_RELEASE_AT) {
            stageEvents.cue = true;
            if (leftSkill.sfx === rightSkill.sfx) {
              soundManager.playAttack(leftSkill.sfx, Math.max(leftSkill.tier, rightSkill.tier));
            } else {
              soundManager.playAttack(leftSkill.sfx, leftSkill.tier, -0.55);
              soundManager.playAttack(rightSkill.sfx, rightSkill.tier, 0.55, 0.045);
            }
          }
          if (!stageEvents.skills) {
            stageEvents.skills = true;
            skillsRef.current.push(
              {
                element: leftMon.element,
                skill: leftSkill,
                startX: leftLaunchX,
                startY: footY - (leftSkill.motion === 'stomp' ? 27 : 140 * FORM_DISPLAY_SCALE[lf.form]),
                targetX: W * 0.5,
                targetY: clashY,
                startedAt: stageStartRef.current + SKILL_RELEASE_AT,
                duration: IMPACT_AT - SKILL_RELEASE_AT,
                fireballRadius: leftMon.profiles[lf.form].fireballRadius,
                visualScale: BATTLE_SKILL_VISUAL_SCALE,
              },
              {
                element: rightMon.element,
                skill: rightSkill,
                startX: rightLaunchX,
                startY: footY - (rightSkill.motion === 'stomp' ? 27 : 140 * FORM_DISPLAY_SCALE[rf.form]),
                targetX: W * 0.5,
                targetY: clashY,
                startedAt: stageStartRef.current + SKILL_RELEASE_AT,
                duration: IMPACT_AT - SKILL_RELEASE_AT,
                fireballRadius: rightMon.profiles[rf.form].fireballRadius,
                visualScale: BATTLE_SKILL_VISUAL_SCALE,
              }
            );
          }
          leftAction = {
            kind: 'attack',
            startedAt: stageStartRef.current + ATTACK_AT,
            motion: leftSkill.motion,
          };
          rightAction = {
            kind: 'attack',
            startedAt: stageStartRef.current + ATTACK_AT,
            motion: rightSkill.motion,
          };
        } else {
          if (!stageEvents.impact && stageT < IMPACT_AT + 0.3) {
            stageEvents.impact = true;
            soundManager.playImpact(0.65 + Math.max(leftSkill.tier, rightSkill.tier) * 0.085);
            spawnElementalParticles(
              particlesRef.current, leftMon.element, W / 2 - 12, clashY,
              32, (leftWins ? 14 : 8) + leftSkill.tier * 2, true, leftSkill
            );
            spawnElementalParticles(
              particlesRef.current, rightMon.element, W / 2 + 12, clashY,
              32, (leftWins ? 8 : 14) + rightSkill.tier * 2, true, rightSkill
            );
          }

          const shockT = stageT - IMPACT_AT;
          if (shockT < 0.42) {
            const sp = shockT / 0.42;
            ctx.save();
            const wave = ctx.createLinearGradient(W * 0.35, clashY, W * 0.65, clashY);
            wave.addColorStop(0, leftSkill.secondary);
            wave.addColorStop(0.5, '#fff8db');
            wave.addColorStop(1, rightSkill.secondary);
            ctx.strokeStyle = wave;
            ctx.globalAlpha = (1 - sp) ** 2 * 0.72;
            ctx.lineWidth = 1 + 5 * (1 - sp);
            ctx.beginPath();
            ctx.ellipse(W / 2, clashY, 18 + sp * 106, 12 + sp * 62, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (!stageEvents.finisher) {
            const winner = leftWins ? leftMon : rightMon;
            const winningForm = leftWins ? lf.form : rf.form;
            const winningSkill = winner.skills[winningForm];
            const losingForm = leftWins ? rf.form : lf.form;
            stageEvents.finisher = {
              element: winner.element,
              skill: winningSkill,
              startX: W / 2,
              startY: clashY,
              targetX: leftWins ? rightHomeX - rightSize * 0.12 : leftHomeX + leftSize * 0.12,
              targetY: footY - (winningSkill.motion === 'stomp' ? 27 : 110 * FORM_DISPLAY_SCALE[losingForm]),
              startedAt: now,
              duration: FINISHER_FLIGHT,
              fireballRadius: winner.profiles[winningForm].fireballRadius,
              visualScale: BATTLE_SKILL_VISUAL_SCALE,
            };
            skillsRef.current.push(stageEvents.finisher);
          }

          const finisher = stageEvents.finisher;
          const landing = skillImpactTime(finisher);
          if (now >= landing) {
            if (stageEvents.finishedAt === undefined) {
              stageEvents.finishedAt = now;
              soundManager.playImpact(1);
              spawnElementalParticles(particlesRef.current, finisher.element, finisher.targetX, finisher.targetY, 38, 18, true, finisher.skill);
            }
            const cheer = { kind: 'cheer' as const, startedAt: stageEvents.finishedAt + 0.1 };
            const defeat = { kind: 'defeat' as const, startedAt: stageEvents.finishedAt };
            leftAction = leftWins ? cheer : defeat;
            rightAction = leftWins ? defeat : cheer;
          }
        }
      } else if (effectiveStage === 'outro') {
        if (!stageEvents.cue && stageT < 0.3) {
          stageEvents.cue = true;
          soundManager.playBattleWin();
        }
        if (leftWins) {
          leftX = W * 0.5;
          leftAction = { kind: 'victory', startedAt: stageStartRef.current };
          rightAction = { kind: 'defeat', startedAt: stageStartRef.current - 5 };
        } else {
          rightX = W * 0.5;
          rightAction = { kind: 'victory', startedAt: stageStartRef.current };
          leftAction = { kind: 'defeat', startedAt: stageStartRef.current - 5 };
        }
      }

      ambientAcc += dt;
      if (ambientAcc > 0.18) {
        ambientAcc = 0;
        if (effectiveStage !== 'outro' || leftWins) {
          spawnElementalParticles(
            particlesRef.current,
            leftMon.element,
            leftX,
            footY - 80,
            75,
            1,
            false,
            leftSkill
          );
        }
        if (effectiveStage !== 'outro' || !leftWins) {
          spawnElementalParticles(
            particlesRef.current,
            rightMon.element,
            rightX,
            footY - 80,
            75,
            1,
            false,
            rightSkill
          );
        }
      }

      const finale = stageEvents.finisher;
      if (finale) drawElementalFinale(ctx, finaleAtlas, finale, now, W, H);

      const leftProfile = leftMon.profiles[lf.form];
      const leftSheet = getReadySpriteSheet(leftMon.id, lf.form);
      const leftIdle = computeIdlePose(
        leftProfile.move,
        now * leftProfile.speed,
        leftProfile.amp,
        lf.form,
        Boolean(leftSheet)
      );
      const { pose: leftPose } = applyActionOverlay(
        leftIdle,
        leftAction,
        now,
        lf.form
      );
      if (leftAction?.kind === 'attack') leftPose.dx = 0;
      drawMonsterSprite(
        ctx,
        leftImg,
        leftProfile,
        leftMon.element,
        leftX,
        footY,
        leftSize,
        leftPose,
        leftFlip,
        now,
        true,
        leftSheet
      );

      const rightProfile = rightMon.profiles[rf.form];
      const rightSheet = getReadySpriteSheet(rightMon.id, rf.form);
      const rightIdle = computeIdlePose(
        rightProfile.move,
        (now + 1.3) * rightProfile.speed,
        rightProfile.amp,
        rf.form,
        Boolean(rightSheet)
      );
      const { pose: rightPose } = applyActionOverlay(
        rightIdle,
        rightAction,
        now,
        rf.form
      );
      const mirroredRightPose = {
        ...rightPose,
        dx: rightAction?.kind === 'attack' ? 0 : -rightPose.dx,
        rot: -rightPose.rot,
      };
      drawMonsterSprite(
        ctx,
        rightImg,
        rightProfile,
        rightMon.element,
        rightX,
        footY,
        rightSize,
        mirroredRightPose,
        rightFlip,
        now,
        true,
        rightSheet
      );

      for (let i = skillsRef.current.length - 1; i >= 0; i--) {
        const done = drawElementalSkill(ctx, skillsRef.current[i], now);
        if (done) skillsRef.current.splice(i, 1);
      }

      updateAndDrawParticles(ctx, particlesRef.current, dt);

      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [lf, rf, match, devOverride, devForceStage, devTestSkill]);

  // Dev-only: one-shot skill test from the selected fighter.
  useEffect(() => {
    if (!IS_DEV || !devTestSkill) return;
    const now = performance.now() / 1000;
    const mon = getMonster(lf.monster);
    const skill = mon.skills[lf.form];
    const footY = H * 0.84;
    const isLeft = devOverride?.side === 'left';
    const size = 225 * FORM_DISPLAY_SCALE[lf.form];
    const launchX = (isLeft ? W * 0.24 : W * 0.76) + (isLeft ? size * 0.4 : -size * 0.4);
    skillsRef.current.push({
      element: mon.element,
      skill,
      startX: launchX,
      startY: footY - 140 * FORM_DISPLAY_SCALE[lf.form],
      targetX: W * 0.5,
      targetY: footY - 85,
      startedAt: now,
      duration: 1.5,
      fireballRadius: mon.profiles[lf.form].fireballRadius,
      visualScale: BATTLE_SKILL_VISUAL_SCALE,
    });
  }, [devTestSkill, lf]);

  return <canvas ref={canvasRef} />;
};
