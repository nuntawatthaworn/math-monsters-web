import type React from 'react';
import { MathMonstersGame } from './mathmonsters/MathMonstersGame';
import { TugOfWarGame } from './tug-of-war/TugOfWarGame';
import { fightArtUrls } from './fight/fighterArt';
import { musicUrl } from '../engine/soundManager';
import { FightGame } from './fight/FightGame';
import { MONSTERS } from '../../shared/monsters';
import { SPRITE_SHEETS } from '../engine/monsterEngine';

export interface GameDef {
  id: string;
  title: string;
  description: string;
  cover: string;
  /** room = multi-device via Socket.IO, local = one screen */
  kinds: ('room' | 'local')[];
  players?: [number, number];
  /** null = free, never gated */
  priceThb: number | null;
  /** files downloaded for offline play as soon as the game opens */
  preload?: string[];
  component: React.FC<{ onExit: () => void }>;
}

export const GAMES: GameDef[] = [
  {
    id: 'mathmonsters',
    title: 'Math Monsters',
    description: 'ตอบโจทย์คณิต เลี้ยงและวิวัฒนาการมอนสเตอร์ แข่งกันในลานประลอง',
    cover: '/assets/covers/math-monsters.webp',
    kinds: ['room', 'local'],
    players: [1, 2],
    priceThb: null,
    // every monster form + animation sheet (~220 MB): children may pick any monster
    preload: [...new Set([
      ...MONSTERS.flatMap((m) => m.sprites),
      ...Object.values(SPRITE_SHEETS).map((s) => s.src),
      '/assets/arena/arena-bg.png',
      '/assets/arena/student-crowd-diverse.webp',
      '/assets/vfx/evolution-aura-frames.webp',
      '/assets/sfx/Monster-Evolution.wav',
      '/assets/sfx/Monster-Evolution-Impact.wav',
    ])],
    component: MathMonstersGame,
  },
  {
    id: 'tug-of-war',
    title: 'ชักเย่อคณิต',
    description: 'ดวลโจทย์คณิต ป.3 ในสนามกีฬาสี แข่งสองทีมบนจอเดียวหรือฝึกเล่นคนเดียว',
    cover: '/assets/covers/tug-of-war.webp',
    kinds: ['local'],
    players: [1, 2],
    priceThb: null,
    // keep in step with the image constants in TugArena.tsx / TugOfWarGame.tsx
    preload: [
      ...[
        'field', 'field-clear-sky', 'match-compact', 'victory-lineup', 'victory-crouch', 'victory-land',
        'banana-slip-blue', 'banana-slip-red', 'stadium-crowd', 'mother-calls', 'dishwashing',
        'dishwashing-icon', 'banana-peel-icon',
      ].map((n) => `/assets/arena/school-tug-of-war-${n}.webp`),
      '/assets/arena/school-cheerleader-dance.webp?v=5',
      '/assets/teacher-beam/answer-sign.png',
      '/assets/teacher-beam/arms-crossed.webp',
    ],
    component: TugOfWarGame,
  },
  {
    id: 'fight-duel',
    title: 'ศึกโจทย์รัตติกาล',
    description: 'ดวลโจทย์คณิต ตอบถูกแล้วตัวละครโจมตีอีกฝั่ง เลือกจอมดาบ จอมเวท พรานเงา หรือหมอ แข่งบนจอเดียว',
    cover: '/assets/covers/fight-duel.webp?v=2',
    kinds: ['local'],
    players: [1, 2],
    priceThb: null,
    preload: [...fightArtUrls, musicUrl('fight'), musicUrl('select')],
    component: FightGame,
  },
];
