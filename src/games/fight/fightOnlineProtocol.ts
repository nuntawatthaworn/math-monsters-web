import type { MathOp } from '../../../shared/config';
import type { FightMode, FightSettings, FighterId } from './fightConfig';
import type { EnglishTopicId } from './englishQuestions';
import type { Move, Side } from './fightRules';

export const FIGHT_NAMESPACE = '/fight';
export const FIGHT_OPS = ['add', 'sub', 'mul', 'div'] as const satisfies readonly MathOp[];
export const FIGHT_CODE = /^[0-9]{5}$/;
export const FIGHT_SIDES = [0, 1] as const;
export const FIGHT_MODES = ['math', 'english'] as const satisfies readonly FightMode[];

export type FightPair<T> = [T, T];
export type FightRoomReply =
  | { ok: true; serverNow: number }
  | { ok: false; error: 'bad-code' | 'missing' | 'full' | 'busy' };

export type FightPlayer = { fighter: FighterId | null; ready: boolean };
export type FightVitals = { id: FighterId; hp: number; shield: number; gauge: number; streak: number };
export type OwnQuestion = {
  id: number;
  label: string;
  choices: number[];
  choiceLabels?: string[];
  lockUntil: number;
  feedback: { text: string; tone: 'correct' | 'wrong'; until: number } | null;
};

type FightRoundBase = { id: number; background: number; settings: FightSettings };
export type FightRound =
  | (FightRoundBase & { phase: 'loading'; fighters: FightPair<FighterId>; loaded: FightPair<boolean> })
  | (FightRoundBase & { phase: 'playing'; fighters: FightPair<FightVitals>; deadline: number; question: OwnQuestion; exhausted: boolean })
  | (FightRoundBase & { phase: 'result'; fighters: FightPair<FightVitals>; winner: Side | 'draw'; rematch: FightPair<boolean>; exhausted: boolean });

export type FightRoom = {
  code: string;
  side: Side;
  players: FightPair<FightPlayer | null>;
  ops: readonly MathOp[];
  settings: FightSettings;
  round: FightRound | null;
};

type FightAnimation = { roundId: number; attackId: number; side: Side; fighter: FighterId; at: number };
export type FightAttack = FightAnimation & { move: Move; streak: number };
export type FightImpact = FightAnimation & { damage: number; absorbed: number; healed: number; shielded: number };

export type FightServerEvents = {
  'fight:state': (state: FightRoom) => void;
  'fight:attack': (attack: FightAttack) => void;
  'fight:impact': (impact: FightImpact) => void;
  'fight:closed': (reason: 'opponent-left' | 'load-timeout' | 'questions-unavailable') => void;
};

export type FightClientEvents = {
  'fight:create': (reply: (response: FightRoomReply) => void) => void;
  'fight:join': (code: string, reply: (response: FightRoomReply) => void) => void;
  'fight:clock': (reply: (serverNow: number) => void) => void;
  'fight:pick': (fighter: FighterId) => void;
  'fight:op': (op: MathOp) => void;
  'fight:setting': (...change: [key: 'mode', value: FightMode | null]
    | [key: 'maxHp' | 'minutes', value: number] | [key: 'englishTopics', value: EnglishTopicId[]]) => void;
  'fight:ready': (ready: boolean) => void;
  'fight:loaded': (roundId: number) => void;
  'fight:answer': (questionId: number, index: number) => void;
  'fight:rematch': (roundId: number) => void;
  'fight:leave': () => void;
};
