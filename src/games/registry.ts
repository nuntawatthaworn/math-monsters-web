import type React from 'react';
import { MathMonstersGame } from './mathmonsters/MathMonstersGame';

export interface GameDef {
  id: string;
  title: string;
  description: string;
  /** monster id (shared/monsters) whose final form is the card art */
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
    cover: 'Abyss',
    kinds: ['room'],
    priceThb: null,
    component: MathMonstersGame,
  },
];
