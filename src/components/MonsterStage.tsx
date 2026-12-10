import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { getMonster } from '../../shared/monsters';
import { shouldFlipBattleSprite } from '../engine/battleSpriteFacing';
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
import type { AttackMotionStyle } from '../../shared/skills';
import {
  drawEvolutionEnergy, evolutionCoverAmount, EVOLUTION_AURA_SRC, EVOLUTION_DURATION, EVOLUTION_REVEAL_AT, SKILL_WINDUP,
} from '../engine/skillPresentation';
import { soundManager } from '../engine/soundManager';

export interface MonsterStageHandle {
  triggerAction: (kind: Exclude<MonsterActionKind, 'evolve'>) => void;
  triggerEvolution: (from: number, to: number) => void;
}

interface MonsterStageProps {
  monsterId: string;
  form: number; // 0..3
  width?: number;
  height?: number;
  flipX?: boolean;
  interactive?: boolean;
  showParticles?: boolean;
  loopAction?: MonsterActionKind | null;
  className?: string;
  onTap?: () => void;
}

export const MonsterStage = React.forwardRef<MonsterStageHandle, MonsterStageProps>(
  function MonsterStage(
    {
      monsterId,
      form,
      width = 280,
      height = 280,
      flipX = false,
      interactive = false,
      showParticles = true,
      loopAction = null,
      className = '',
      onTap,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const actionRef = useRef<{
      kind: MonsterActionKind;
      startedAt: number;
      motion?: AttackMotionStyle;
    } | null>(null);
    const evolutionRef = useRef<{ from: number; to: number; startedAt: number } | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const attackRef = useRef<{ effect: SkillEffect; launched: boolean; landed: boolean } | null>(null);
    const phaseOffsetRef = useRef(Math.random() * 15);

    const monster = getMonster(monsterId);
    const clampedForm = Math.max(0, Math.min(3, form));

    useImperativeHandle(ref, () => ({
      triggerAction(kind: Exclude<MonsterActionKind, 'evolve'>) {
        if (evolutionRef.current) return;
        const now = performance.now() / 1000;
        const activeSkill = monster.skills[clampedForm];
        actionRef.current = {
          kind,
          startedAt: now,
          motion: kind === 'attack' ? activeSkill.motion : undefined,
        };
        const cx = width / 2;
        const cy = height * 0.54;
        if (kind === 'attack') {
          const fireballRadius = monster.profiles[clampedForm].fireballRadius;
          const direction = flipX ? -1 : 1;
          const ground = activeSkill.motion === 'stomp';
          attackRef.current = {
            launched: false,
            landed: false,
            effect: {
              element: monster.element,
              skill: activeSkill,
              startX: cx + direction * width * 0.1,
              startY: ground ? height * 0.82 : height * (0.83 - FORM_DISPLAY_SCALE[clampedForm] * 0.37),
              targetX: cx + direction * width * 0.28,
              targetY: ground ? height * 0.82 : height * (0.78 - FORM_DISPLAY_SCALE[clampedForm] * 0.37),
              startedAt: now + SKILL_WINDUP,
              duration: 0.48,
              fireballRadius,
            },
          };
        } else {
          spawnElementalParticles(
            particlesRef.current, monster.element, cx, cy, Math.min(width, height) * 0.35, 14, true, activeSkill
          );
        }
      },
      triggerEvolution(from, to) {
        const now = performance.now() / 1000;
        const current = evolutionRef.current;
        const visibleForm = current && now - current.startedAt < EVOLUTION_REVEAL_AT ? current.from : from;
        actionRef.current = null;
        attackRef.current = null;
        particlesRef.current = [];
        evolutionRef.current = { from: visibleForm, to, startedAt: now };
        soundManager.playEvolve(monster.skills[to].tier);
      },
    }));

    useEffect(() => {
      monster.sprites.forEach(getCachedImage);
      monster.sprites.forEach((_, form) => getReadySpriteSheet(monster.id, form));
    }, [monster]);

    useEffect(() => {
      const evolution = evolutionRef.current;
      if (evolution && evolution.to !== clampedForm) evolutionRef.current = null;
    }, [clampedForm]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const evolutionAtlas = getCachedImage(EVOLUTION_AURA_SRC);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;

      let raf = 0;
      let lastTime = performance.now() / 1000;
      let ambientAcc = 0;

      const render = () => {
        const now = performance.now() / 1000;
        const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
        lastTime = now;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        let evolution = evolutionRef.current;
        if (evolution && now - evolution.startedAt >= EVOLUTION_DURATION) {
          evolutionRef.current = null;
          evolution = null;
        }
        const evolveProgress = evolution ? now - evolution.startedAt : 0;
        const targetForm = evolution?.to ?? clampedForm;
        const displayForm = evolution && evolveProgress < EVOLUTION_REVEAL_AT ? evolution.from : targetForm;
        const activeAction = evolution
          ? { kind: 'evolve' as const, startedAt: evolution.startedAt }
          : actionRef.current ?? (loopAction ? { kind: loopAction, startedAt: 0 } : null);

        const profile = monster.profiles[displayForm];
        const img = getCachedImage(monster.sprites[displayForm]);
        const sheet = getReadySpriteSheet(monster.id, displayForm);

        const baseSize = height * 0.76;
        const boxSize = baseSize * FORM_DISPLAY_SCALE[displayForm];
        const centerX = width / 2;
        const footY = height * 0.88;

        const nextSkill = monster.skills[targetForm];
        const evolutionSize = baseSize * FORM_DISPLAY_SCALE[targetForm];
        if (evolution) {
          drawEvolutionEnergy(ctx, centerX, footY, evolutionSize, evolveProgress, monster.element, nextSkill, false, evolutionAtlas);
        }

        const idle = computeIdlePose(
          profile.move,
          (now + phaseOffsetRef.current) * profile.speed,
          profile.amp,
          displayForm,
          Boolean(sheet)
        );
        const { pose, finished } = applyActionOverlay(idle, activeAction, now, displayForm);
        if (evolution) pose.alpha *= 1 - evolutionCoverAmount(evolveProgress);
        if (finished && actionRef.current) {
          actionRef.current = null;
        }

        if (showParticles && !evolution) {
          ambientAcc += dt;
          if (ambientAcc >= 0.22) {
            ambientAcc = 0;
            spawnElementalParticles(
              particlesRef.current,
              monster.element,
              centerX,
              footY - boxSize * 0.35,
              boxSize * 0.42,
              1,
              false,
              monster.skills[displayForm]
            );
          }
        }

        drawMonsterSprite(
          ctx,
          img,
          profile,
          monster.element,
          centerX,
          footY,
          boxSize,
          flipX ? { ...pose, rot: -pose.rot } : pose,
          shouldFlipBattleSprite(monster.id, displayForm, flipX ? 'left' : 'right'),
          now,
          true,
          sheet
        );

        if (evolution) {
          drawEvolutionEnergy(ctx, centerX, footY, evolutionSize, evolveProgress, monster.element, nextSkill, true, evolutionAtlas);
        }

        const attack = attackRef.current;
        if (attack) {
          const age = now - attack.effect.startedAt;
          const skill = attack.effect.skill;
          if (!attack.launched && age >= 0) {
            attack.launched = true;
            if (age < 0.22 && skill) soundManager.playAttack(skill.sfx, skill.tier);
          }
          if (!attack.landed && age >= attack.effect.duration) {
            attack.landed = true;
            if (age < attack.effect.duration + 0.2) soundManager.playImpact(0.45);
          }
          if (drawElementalSkill(ctx, attack.effect, now)) attackRef.current = null;
        }

        updateAndDrawParticles(ctx, particlesRef.current, dt);

        raf = requestAnimationFrame(render);
      };

      raf = requestAnimationFrame(render);
      return () => cancelAnimationFrame(raf);
    }, [monster, clampedForm, width, height, flipX, showParticles, loopAction]);

    const handleClick = () => {
      if (!interactive || evolutionRef.current) return;
      const now = performance.now() / 1000;
      actionRef.current = { kind: 'cheer', startedAt: now };
      spawnElementalParticles(
        particlesRef.current,
        monster.element,
        width / 2,
        height * 0.56,
        Math.min(width, height) * 0.35,
        14,
        true,
        monster.skills[clampedForm]
      );
      onTap?.();
    };

    return (
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        style={{ width, maxWidth: '100%', height: 'auto', aspectRatio: `${width} / ${height}` }}
        className={`${interactive ? 'cursor-pointer' : ''} ${className}`}
      />
    );
  }
);
