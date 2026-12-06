import React, { useEffect, useRef } from 'react';
import { getMonster } from '../../shared/monsters';
import type { BattleMatchInfo, StandingEntry } from '../../shared/types';
import type { AttackMotionStyle, MonsterStageSkill, SkillVfxKind } from '../../shared/skills';
import {
  applyActionOverlay,
  computeIdlePose,
  drawElementalSkill,
  drawMonsterSprite,
  FORM_DISPLAY_SCALE,
  getCachedImage,
  getReadySpriteSheet,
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
const SKILL_RELEASE_AT = 0.35;
const IMPACT_AT = 0.95;

const MELEE_SKILLS: ReadonlySet<SkillVfxKind> = new Set([
  'claw_slash', 'scythe_cross', 'fang_bite', 'horn_charge', 'pincer_snap', 'venom_stinger',
]);

function battleAttackMotion(skill: MonsterStageSkill, melee: boolean): AttackMotionStyle {
  if (melee || skill.motion === 'jelly' || skill.motion === 'stomp') return skill.motion;
  return 'cast';
}

interface BattleArenaCanvasProps {
  leftFighter: StandingEntry;
  rightFighter: StandingEntry;
  match: BattleMatchInfo;
}

export const BattleArenaCanvas: React.FC<BattleArenaCanvasProps> = ({
  leftFighter,
  rightFighter,
  match,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const skillsRef = useRef<SkillEffect[]>([]);
  const stageStartRef = useRef<number>(performance.now() / 1000);
  const lastStageKeyRef = useRef<string>('');
  const stageEventsRef = useRef<{ skills?: boolean; cue?: boolean; impact?: boolean }>({});

  useEffect(() => {
    const key = `${match.matchIndex}-${match.stage}`;
    if (key !== lastStageKeyRef.current) {
      lastStageKeyRef.current = key;
      stageStartRef.current = performance.now() / 1000;
      stageEventsRef.current = {};
      skillsRef.current = [];
    }
  }, [match.matchIndex, match.stage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 440;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    const leftMon = getMonster(leftFighter.monster);
    const rightMon = getMonster(rightFighter.monster);
    const leftFlip = shouldFlipBattleSprite(leftMon.id, leftFighter.form, 'right');
    const rightFlip = shouldFlipBattleSprite(rightMon.id, rightFighter.form, 'left');
    const leftImg = getCachedImage(leftMon.sprites[leftFighter.form]);
    const rightImg = getCachedImage(rightMon.sprites[rightFighter.form]);
    const leftSkill = leftMon.skills[leftFighter.form];
    const rightSkill = rightMon.skills[rightFighter.form];
    const leftMelee = MELEE_SKILLS.has(leftSkill.vfx);
    const rightMelee = MELEE_SKILLS.has(rightSkill.vfx);
    const leftMotion = battleAttackMotion(leftSkill, leftMelee);
    const rightMotion = battleAttackMotion(rightSkill, rightMelee);
    const leftHomeX = W * 0.24;
    const rightHomeX = W * 0.76;
    const advance = W * 0.17;
    const leftSize = 225 * FORM_DISPLAY_SCALE[leftFighter.form];
    const rightSize = 225 * FORM_DISPLAY_SCALE[rightFighter.form];
    const leftLaunchX = leftMelee ? W * 0.34 : leftHomeX + leftSize * 0.4;
    const rightLaunchX = rightMelee ? W * 0.66 : rightHomeX - rightSize * 0.4;

    let raf = 0;
    let lastTime = performance.now() / 1000;
    let ambientAcc = 0;

    const render = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;
      const stageT = now - stageStartRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let shakeX = 0;
      let shakeY = 0;
      if (match.stage === 'clash' && stageT >= IMPACT_AT && stageT < IMPACT_AT + 0.55) {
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
      drawArenaCrowd(ctx, W, now, match.stage !== 'intro');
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
      const leftWins = match.winnerId === leftFighter.id;
      const stageEvents = stageEventsRef.current;
      const clashY = footY - (leftSkill.motion === 'stomp' && rightSkill.motion === 'stomp' ? 27 : 85);

      if (match.stage === 'intro') {
        if (!stageEvents.cue && stageT < 0.3) {
          stageEvents.cue = true;
          soundManager.playBattleReady();
        }
        leftAction = { kind: 'charge', startedAt: stageStartRef.current };
        rightAction = { kind: 'charge', startedAt: stageStartRef.current };
      } else if (match.stage === 'clash') {
        if (stageT < IMPACT_AT) {
          if (!stageEvents.cue && stageT >= SKILL_RELEASE_AT && stageT < 0.55) {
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
                startY: footY - (leftSkill.motion === 'stomp' ? 27 : 140 * FORM_DISPLAY_SCALE[leftFighter.form]),
                targetX: W * 0.5,
                targetY: clashY,
                startedAt: stageStartRef.current + SKILL_RELEASE_AT,
                duration: IMPACT_AT - SKILL_RELEASE_AT,
                fireballRadius: leftMon.profiles[leftFighter.form].fireballRadius,
              },
              {
                element: rightMon.element,
                skill: rightSkill,
                startX: rightLaunchX,
                startY: footY - (rightSkill.motion === 'stomp' ? 27 : 140 * FORM_DISPLAY_SCALE[rightFighter.form]),
                targetX: W * 0.5,
                targetY: clashY,
                startedAt: stageStartRef.current + SKILL_RELEASE_AT,
                duration: IMPACT_AT - SKILL_RELEASE_AT,
                fireballRadius: rightMon.profiles[rightFighter.form].fireballRadius,
              }
            );
          }
          const p = Math.min(1, stageT / IMPACT_AT);
          const ease = p * p * (3 - 2 * p);
          if (leftMelee) leftX += advance * ease;
          if (rightMelee) rightX -= advance * ease;
          leftAction = {
            kind: 'attack',
            startedAt: stageStartRef.current + ATTACK_AT,
            motion: leftMotion,
          };
          rightAction = {
            kind: 'attack',
            startedAt: stageStartRef.current + ATTACK_AT,
            motion: rightMotion,
          };
        } else {
          if (!stageEvents.impact && stageT < IMPACT_AT + 0.3) {
            stageEvents.impact = true;
            soundManager.playImpact(0.65 + Math.max(leftSkill.tier, rightSkill.tier) * 0.085);
            spawnElementalParticles(
              particlesRef.current, leftMon.element, W / 2 - 12, clashY,
              40, (leftWins ? 18 : 10) + leftSkill.tier * 3, true, leftSkill
            );
            spawnElementalParticles(
              particlesRef.current, rightMon.element, W / 2 + 12, clashY,
              40, (leftWins ? 10 : 18) + rightSkill.tier * 3, true, rightSkill
            );
          }

          if (leftMelee) leftX += advance;
          if (rightMelee) rightX -= advance;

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
            ctx.ellipse(W / 2, clashY, 22 + sp * 132, 15 + sp * 77, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (leftWins) {
            leftAction = { kind: 'cheer', startedAt: stageStartRef.current + 1.05 };
            rightAction = { kind: 'defeat', startedAt: stageStartRef.current + IMPACT_AT };
          } else {
            leftAction = { kind: 'defeat', startedAt: stageStartRef.current + IMPACT_AT };
            rightAction = { kind: 'cheer', startedAt: stageStartRef.current + 1.05 };
          }
        }
      } else if (match.stage === 'outro') {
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
        if (match.stage !== 'outro' || leftWins) {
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
        if (match.stage !== 'outro' || !leftWins) {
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

      const leftProfile = leftMon.profiles[leftFighter.form];
      const leftSheet = getReadySpriteSheet(leftMon.id, leftFighter.form);
      const leftIdle = computeIdlePose(
        leftProfile.move,
        now * leftProfile.speed,
        leftProfile.amp,
        leftFighter.form,
        Boolean(leftSheet)
      );
      const { pose: leftPose } = applyActionOverlay(
        leftIdle,
        leftAction,
        now,
        leftFighter.form
      );
      if (leftAction?.kind === 'attack' && !leftMelee) leftPose.dx = 0;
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

      const rightProfile = rightMon.profiles[rightFighter.form];
      const rightSheet = getReadySpriteSheet(rightMon.id, rightFighter.form);
      const rightIdle = computeIdlePose(
        rightProfile.move,
        (now + 1.3) * rightProfile.speed,
        rightProfile.amp,
        rightFighter.form,
        Boolean(rightSheet)
      );
      const { pose: rightPose } = applyActionOverlay(
        rightIdle,
        rightAction,
        now,
        rightFighter.form
      );
      const mirroredRightPose = {
        ...rightPose,
        dx: rightAction?.kind === 'attack' && !rightMelee ? 0 : -rightPose.dx,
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
  }, [leftFighter, rightFighter, match]);

  return <canvas ref={canvasRef} />;
};
