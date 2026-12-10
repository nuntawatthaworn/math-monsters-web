import type { SkillEffect } from '../monsterEngine';
import type { skillPalette } from '../skillPresentation';

export type SkillPalette = ReturnType<typeof skillPalette>;

export interface SkillRenderContext {
  ctx: CanvasRenderingContext2D;
  effect: SkillEffect;
  palette: SkillPalette;
  x: number;
  y: number;
  dir: number;
  t: number;
  u: number;
  nowSec: number;
  duration: number;
}

export type SkillRenderer = (context: SkillRenderContext) => void;
