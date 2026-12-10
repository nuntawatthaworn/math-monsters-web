import type { GamePhase, MathOp } from './config';

export interface PlayerPublic {
  id: string;
  name: string;
  monster: string;
  score: number;
  form: number;
  streak: number;
  isHost: boolean;
  isBot?: boolean;
  connected: boolean;
}

export interface RoomSettings {
  durationMinutes: number;
  ops: MathOp[];
}

export interface RoomSnapshot {
  code: string;
  phase: GamePhase;
  isSolo: boolean;
  hostId: string;
  settings: RoomSettings;
  players: PlayerPublic[];
  quizEndsAt: number | null;
  battleState: BattlePublicState | null;
  standings: StandingEntry[];
  canReviewMistake?: boolean;
}

export interface TutorReview {
  question: string;
  equation: string;
  selectedAnswer: number;
  correctAnswer: number;
  lesson: string;
  explanation: string;
  source: 'ai' | 'lesson';
}

export interface QuestionPublic {
  id: string;
  question: string;
  choices: number[];
  op: MathOp;
  difficulty: 1 | 2 | 3;
}

export interface AnswerResult {
  correct: boolean;
  correctIndex: number;
  selectedIndex: number;
  score: number;
  delta: number;
  form: number;
  evolved: boolean;
  previousForm: number;
  streak: number;
  wrongCountTowardsPenalty: number;
}

export interface StandingEntry {
  id: string;
  name: string;
  monster: string;
  score: number;
  form: number;
  rank: number;
  isBot?: boolean;
}

export interface BattleMatchInfo {
  matchIndex: number;
  totalMatches: number;
  leftId: string;
  rightId: string;
  stage: 'order' | 'intro' | 'clash' | 'outro';
  winnerId?: string;
  loserId?: string;
}

export interface BattlePublicState {
  standings: StandingEntry[];
  match: BattleMatchInfo | null;
}
