import type React from 'react';
import { MathMonstersGame } from './mathmonsters/MathMonstersGame';
import { TugOfWarGame } from './tug-of-war/TugOfWarGame';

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
    component: TugOfWarGame,
  },
];
