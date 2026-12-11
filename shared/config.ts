export type MathOp = 'add' | 'sub' | 'mul' | 'div';
export type ElementType =
  | 'fire'
  | 'water'
  | 'nature'
  | 'thunder'
  | 'ice'
  | 'earth'
  | 'wind'
  | 'light'
  | 'dark';

export type GamePhase = 'lobby' | 'quiz' | 'battle' | 'results';

export const CONFIG = {
  MAX_PLAYERS: 20,
  MIN_PLAYERS: 1,
  DURATION_OPTIONS: [3, 5, 10] as const,
  MAX_DURATION: 180, // minutes, for custom times
  DEFAULT_DURATION: 3,
  QUESTION_OPS: ['add', 'sub', 'mul', 'div'] as MathOp[],
  POINTS_PER_CORRECT: 1,
  WRONG_ANSWERS_PER_PENALTY: 2,
  FEEDBACK_DELAY_MS: 800,
  EVOLVE_THRESHOLDS: [10, 20, 30] as const,
  BATTLE: {
    ORDER_SHOW_MS: 2800,
    INTRO_MS: 1400,
    RUN_MS: 1100,
    CLASH_MS: 3200,
    OUTRO_MS: 2600,
  },
  RESULT_TIME_MS: 20000,
} as const;

export const FORM_LABELS = [
  'ร่าง 1 • เยลลี่',
  'ร่าง 2 • เติบโต',
  'ร่าง 3 • พัฒนาขั้นสูง',
  'ร่าง 4 • ร่างสุดยอด',
] as const;

export const OP_META: Record<MathOp, { symbol: string; label: string; color: string }> = {
  add: { symbol: '+', label: 'บวก', color: '#22c55e' },
  sub: { symbol: '−', label: 'ลบ', color: '#f97316' },
  mul: { symbol: '×', label: 'คูณ', color: '#3b82f6' },
  div: { symbol: '÷', label: 'หาร', color: '#a855f7' },
};

export const ELEMENT_META: Record<
  ElementType,
  {
    label: string;
    primary: string;
    secondary: string;
    glow: string;
    bg: string;
    skillName: string;
  }
> = {
  fire: {
    label: 'ไฟ',
    primary: '#ff5722',
    secondary: '#ffca28',
    glow: 'rgba(255, 87, 34, 0.55)',
    bg: 'linear-gradient(135deg, #431407 0%, #9a3412 100%)',
    skillName: 'ลูกไฟอัคคี',
  },
  water: {
    label: 'น้ำ',
    primary: '#0ea5e9',
    secondary: '#67e8f9',
    glow: 'rgba(14, 165, 233, 0.55)',
    bg: 'linear-gradient(135deg, #082f49 0%, #0369a1 100%)',
    skillName: 'คลื่นวารี',
  },
  nature: {
    label: 'ธรรมชาติ',
    primary: '#22c55e',
    secondary: '#bef264',
    glow: 'rgba(34, 197, 94, 0.55)',
    bg: 'linear-gradient(135deg, #052e16 0%, #15803d 100%)',
    skillName: 'พายุใบไม้',
  },
  thunder: {
    label: 'สายฟ้า',
    primary: '#facc15',
    secondary: '#38bdf8',
    glow: 'rgba(250, 204, 21, 0.6)',
    bg: 'linear-gradient(135deg, #2e1065 0%, #854d0e 100%)',
    skillName: 'อัสนีบาต',
  },
  ice: {
    label: 'น้ำแข็ง',
    primary: '#38bdf8',
    secondary: '#e0f2fe',
    glow: 'rgba(125, 211, 252, 0.6)',
    bg: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 100%)',
    skillName: 'ผลึกเหมันต์',
  },
  earth: {
    label: 'ดิน',
    primary: '#d97706',
    secondary: '#fde68a',
    glow: 'rgba(217, 119, 6, 0.55)',
    bg: 'linear-gradient(135deg, #292524 0%, #78350f 100%)',
    skillName: 'ศิลาถล่ม',
  },
  wind: {
    label: 'ลม',
    primary: '#2dd4bf',
    secondary: '#ccfbf1',
    glow: 'rgba(45, 212, 191, 0.55)',
    bg: 'linear-gradient(135deg, #042f2e 0%, #0f766e 100%)',
    skillName: 'คมดาบวายุ',
  },
  light: {
    label: 'แสง',
    primary: '#fde047',
    secondary: '#fef9c3',
    glow: 'rgba(253, 224, 71, 0.65)',
    bg: 'linear-gradient(135deg, #422006 0%, #a16207 100%)',
    skillName: 'ลำแสงสุริยะ',
  },
  dark: {
    label: 'ความมืด',
    primary: '#a855f7',
    secondary: '#f472b6',
    glow: 'rgba(168, 85, 247, 0.6)',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #581c87 100%)',
    skillName: 'คลื่นเงาอนธการ',
  },
};

export function formForScore(score: number): number {
  let form = 0;
  for (const threshold of CONFIG.EVOLVE_THRESHOLDS) {
    if (score >= threshold) form += 1;
  }
  return form;
}

export function nextThresholdForScore(score: number): number | null {
  for (const threshold of CONFIG.EVOLVE_THRESHOLDS) {
    if (score < threshold) return threshold;
  }
  return null;
}

export function difficultyForScore(score: number): 1 | 2 | 3 {
  if (score >= 20) return 3;
  if (score >= 10) return 2;
  return 1;
}
