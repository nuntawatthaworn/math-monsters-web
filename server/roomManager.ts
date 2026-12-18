import type { Server, Socket } from '../worker/src/socketShim';
import {
  CONFIG,
  difficultyForScore,
  formForScore,
  type GamePhase,
  type MathOp,
} from '../shared/config';
import { MONSTERS } from '../shared/monsters';
import type {
  AnswerResult,
  BattlePublicState,
  PlayerPublic,
  RoomSettings,
  RoomSnapshot,
  StandingEntry,
  TutorReview,
} from '../shared/types';
import { reviewMistake, type TutorConfig } from './mathTutor';
import {
  generateQuestion,
  toPublicQuestion,
  type ServerQuestion,
} from './questionGenerator';

interface InternalPlayer {
  id: string;
  socketId: string | null;
  name: string;
  monster: string;
  score: number;
  lastScoreTime: number;
  joinOrder: number;
  streak: number;
  wrongCount: number;
  currentQuestion: ServerQuestion | null;
  lockedUntil: number;
  isBot?: boolean;
  connected: boolean;
}

interface Room {
  code: string;
  isSolo: boolean;
  phase: GamePhase;
  hostId: string;
  settings: RoomSettings;
  players: Map<string, InternalPlayer>;
  nextJoinOrder: number;
  quizEndsAt: number | null;
  quizTimer: ReturnType<typeof setTimeout> | null;
  battleTimers: ReturnType<typeof setTimeout>[];
  battleState: BattlePublicState | null;
  standings: StandingEntry[];
  lastMistake?: { question: ServerQuestion; selectedAnswer: number };
  tutorReview?: Promise<TutorReview>;
}

const BOT_NAMES = ['บอทสายฟ้า', 'บอทนักคิด', 'บอทมังกร', 'บอทอัจฉริยะ'];

function generateRoomCode(existing: Set<string>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existing.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function randomMonster(exclude?: Set<string>): string {
  const pool = exclude
    ? MONSTERS.filter((m) => !exclude.has(m.id))
    : MONSTERS;
  const list = pool.length > 0 ? pool : MONSTERS;
  return list[Math.floor(Math.random() * list.length)].id;
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private socketToRoom = new Map<string, { code: string; playerId: string }>();
  private io: Server;
  private tutor: TutorConfig;

  constructor(io: Server, tutor: TutorConfig) {
    this.io = io;
    this.tutor = tutor;
  }

  private clearTimers(room: Room) {
    if (room.quizTimer) {
      clearTimeout(room.quizTimer);
      room.quizTimer = null;
    }
    for (const t of room.battleTimers) clearTimeout(t);
    room.battleTimers = [];
  }

  private toPublicPlayer(room: Room, p: InternalPlayer): PlayerPublic {
    return {
      id: p.id,
      name: p.name,
      monster: p.monster,
      score: p.score,
      form: formForScore(p.score),
      streak: p.streak,
      isHost: p.id === room.hostId,
      isBot: p.isBot,
      connected: p.connected,
    };
  }

  private snapshot(room: Room): RoomSnapshot {
    return {
      code: room.code,
      phase: room.phase,
      isSolo: room.isSolo,
      hostId: room.hostId,
      settings: {
        durationMinutes: room.settings.durationMinutes,
        ops: [...room.settings.ops],
      },
      players: Array.from(room.players.values()).map((p) =>
        this.toPublicPlayer(room, p)
      ),
      quizEndsAt: room.quizEndsAt,
      battleState: room.battleState,
      standings: room.standings,
      canReviewMistake: room.isSolo && room.phase === 'results' && Boolean(room.lastMistake),
    };
  }

  private broadcastRoom(room: Room) {
    this.io.to(room.code).emit('room:update', this.snapshot(room));
  }

  createRoom(
    socket: Socket,
    name: string,
    isSolo: boolean
  ): { ok: true; room: RoomSnapshot; playerId: string } {
    this.leaveRoom(socket);

    const code = generateRoomCode(new Set(this.rooms.keys()));
    const playerId = socket.id;
    const cleanName = name.trim().slice(0, 20) || 'ผู้เล่น 1';

    const player: InternalPlayer = {
      id: playerId,
      socketId: socket.id,
      name: cleanName,
      monster: MONSTERS[0].id,
      score: 0,
      lastScoreTime: Number.MAX_SAFE_INTEGER,
      joinOrder: 1,
      streak: 0,
      wrongCount: 0,
      currentQuestion: null,
      lockedUntil: 0,
      connected: true,
    };

    const room: Room = {
      code,
      isSolo,
      phase: 'lobby',
      hostId: playerId,
      settings: {
        durationMinutes: CONFIG.DEFAULT_DURATION,
        ops: ['add'],
      },
      players: new Map([[playerId, player]]),
      nextJoinOrder: 2,
      quizEndsAt: null,
      quizTimer: null,
      battleTimers: [],
      battleState: null,
      standings: [],
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socket.id, { code, playerId });
    socket.join(code);

    return { ok: true, room: this.snapshot(room), playerId };
  }

  joinRoom(
    socket: Socket,
    rawCode: string,
    name: string
  ): { ok: true; room: RoomSnapshot; playerId: string } | { ok: false; error: string } {
    this.leaveRoom(socket);

    const code = rawCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `ไม่พบห้องรหัส "${code}"` };
    }
    if (room.isSolo) {
      return { ok: false, error: 'ห้องนี้เป็นโหมดฝึกคนเดียว' };
    }
    if (room.players.size >= CONFIG.MAX_PLAYERS) {
      return { ok: false, error: 'ห้องเต็มแล้ว' };
    }
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'ห้องนี้กำลังเล่นอยู่ รอรอบถัดไปนะ' };
    }

    const playerId = socket.id;
    const usedMonsters = new Set(Array.from(room.players.values()).map((p) => p.monster));
    const cleanName = name.trim().slice(0, 20) || `ผู้เล่น ${room.nextJoinOrder}`;

    const player: InternalPlayer = {
      id: playerId,
      socketId: socket.id,
      name: cleanName,
      monster: randomMonster(usedMonsters),
      score: 0,
      lastScoreTime: Number.MAX_SAFE_INTEGER,
      joinOrder: room.nextJoinOrder++,
      streak: 0,
      wrongCount: 0,
      currentQuestion: null,
      lockedUntil: 0,
      connected: true,
    };

    room.players.set(playerId, player);
    this.socketToRoom.set(socket.id, { code, playerId });
    socket.join(code);
    this.broadcastRoom(room);

    return { ok: true, room: this.snapshot(room), playerId };
  }

  leaveRoom(socket: Socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;

    this.socketToRoom.delete(socket.id);
    socket.leave(info.code);

    const room = this.rooms.get(info.code);
    if (!room) return;

    room.players.delete(info.playerId);

    const humans = Array.from(room.players.values()).filter((p) => !p.isBot);
    if (humans.length === 0) {
      this.clearTimers(room);
      this.rooms.delete(room.code);
      return;
    }

    if (room.hostId === info.playerId) {
      room.hostId = humans[0].id;
    }

    this.broadcastRoom(room);
  }

  private getRoomAndPlayer(socket: Socket): { room: Room; player: InternalPlayer } | null {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return null;
    const room = this.rooms.get(info.code);
    if (!room) return null;
    const player = room.players.get(info.playerId);
    if (!player) return null;
    return { room, player };
  }

  selectMonster(socket: Socket, monsterId: string) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (!MONSTERS.some((m) => m.id === monsterId)) return;

    ctx.player.monster = monsterId;
    this.broadcastRoom(ctx.room);
  }

  setDuration(socket: Socket, minutes: number) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (ctx.player.id !== ctx.room.hostId) return;
    if (typeof minutes !== 'number' || !(minutes > 0 && minutes <= CONFIG.MAX_DURATION)) return;

    ctx.room.settings.durationMinutes = minutes;
    this.broadcastRoom(ctx.room);
  }

  toggleOp(socket: Socket, op: MathOp) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (ctx.player.id !== ctx.room.hostId) return;
    if (!CONFIG.QUESTION_OPS.includes(op)) return;

    const exists = ctx.room.settings.ops.includes(op);
    if (exists) {
      if (ctx.room.settings.ops.length <= 1) return; // keep at least 1 op
      ctx.room.settings.ops = ctx.room.settings.ops.filter((o) => o !== op);
    } else {
      ctx.room.settings.ops.push(op);
    }
    this.broadcastRoom(ctx.room);
  }

  startGame(socket: Socket) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (ctx.player.id !== ctx.room.hostId) return;

    const { room } = ctx;
    this.clearTimers(room);
    room.lastMistake = undefined;
    room.tutorReview = undefined;

    // Remove any leftover bots from previous rounds
    for (const [id, p] of room.players) {
      if (p.isBot) room.players.delete(id);
    }

    // Reset all human players
    for (const p of room.players.values()) {
      p.score = 0;
      p.lastScoreTime = Number.MAX_SAFE_INTEGER;
      p.streak = 0;
      p.wrongCount = 0;
      p.lockedUntil = 0;
      p.currentQuestion = generateQuestion(room.settings.ops, 1);
    }

    room.phase = 'quiz';
    room.battleState = null;
    room.standings = [];
    const durationMs = room.settings.durationMinutes * 60 * 1000;
    room.quizEndsAt = Date.now() + durationMs;

    this.broadcastRoom(room);

    // Send first question individually to each player (never includes answer)
    for (const p of room.players.values()) {
      if (p.socketId && p.currentQuestion) {
        this.io.to(p.socketId).emit('quiz:question', toPublicQuestion(p.currentQuestion));
      }
    }

    room.quizTimer = setTimeout(() => {
      this.finishQuizAndStartBattle(room);
    }, durationMs);
  }

  submitAnswer(socket: Socket, questionId: string, selectedIndex: number) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'quiz') return;
    const { room, player } = ctx;

    const now = Date.now();
    if (!player.currentQuestion || player.currentQuestion.id !== questionId) return;
    if (now < player.lockedUntil) return;

    const q = player.currentQuestion;
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= q.choices.length) return;
    const correct = selectedIndex === q.answerIndex;
    const prevForm = formForScore(player.score);
    let delta = 0;

    if (correct) {
      delta = CONFIG.POINTS_PER_CORRECT;
      player.score += delta;
      player.lastScoreTime = now;
      player.streak += 1;
    } else {
      if (room.isSolo) {
        room.lastMistake = { question: q, selectedAnswer: q.choices[selectedIndex] };
      }
      player.streak = 0;
      player.wrongCount += 1;
      if (player.wrongCount >= CONFIG.WRONG_ANSWERS_PER_PENALTY) {
        player.wrongCount = 0;
        if (player.score > 0) {
          delta = -1;
          player.score = Math.max(0, player.score - 1);
        }
      }
    }

    const newForm = formForScore(player.score);
    const evolved = newForm > prevForm;

    player.lockedUntil = now + CONFIG.FEEDBACK_DELAY_MS;
    player.currentQuestion = null;

    const result: AnswerResult = {
      correct,
      correctIndex: q.answerIndex,
      selectedIndex,
      score: player.score,
      delta,
      form: newForm,
      evolved,
      previousForm: prevForm,
      streak: player.streak,
      wrongCountTowardsPenalty: player.wrongCount,
    };

    socket.emit('quiz:result', result);
    this.broadcastRoom(room);

    // Issue next question after feedback delay (slightly longer if evolved)
    const nextDelay = evolved ? 2200 : CONFIG.FEEDBACK_DELAY_MS;
    const t = setTimeout(() => {
      if (room.phase !== 'quiz') return;
      const diff = difficultyForScore(player.score);
      const nextQ = generateQuestion(room.settings.ops, diff);
      player.currentQuestion = nextQ;
      if (player.socketId) {
        this.io.to(player.socketId).emit('quiz:question', toPublicQuestion(nextQ));
      }
    }, nextDelay);
    room.battleTimers.push(t);
  }

  endQuizEarly(socket: Socket) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'quiz') return;
    if (ctx.player.id !== ctx.room.hostId) return;

    this.finishQuizAndStartBattle(ctx.room);
  }

  debugAddScore(socket: Socket, amount = 10) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || ctx.room.phase !== 'quiz') return;
    const { room, player } = ctx;

    const cleanAmount = Math.max(1, Math.min(30, Math.floor(Number(amount) || 10)));
    const now = Date.now();
    const prevForm = formForScore(player.score);
    player.score += cleanAmount;
    player.lastScoreTime = now;
    player.streak += 1;

    const newForm = formForScore(player.score);
    const evolved = newForm > prevForm;

    const result: AnswerResult = {
      correct: true,
      correctIndex: -1,
      selectedIndex: -1,
      score: player.score,
      delta: cleanAmount,
      form: newForm,
      evolved,
      previousForm: prevForm,
      streak: player.streak,
      wrongCountTowardsPenalty: player.wrongCount,
    };

    socket.emit('quiz:result', result);
    this.broadcastRoom(room);
  }

  private outranks(a: InternalPlayer, b: InternalPlayer): boolean {
    if (a.score !== b.score) return a.score > b.score;
    if (a.lastScoreTime !== b.lastScoreTime) return a.lastScoreTime < b.lastScoreTime;
    return a.joinOrder < b.joinOrder;
  }

  private finishQuizAndStartBattle(room: Room) {
    if (room.phase !== 'quiz') return;
    this.clearTimers(room);

    // If only 1 player (solo or 1-person room), add 3 fun AI bots so the Battle Arena is exciting!
    if (room.players.size === 1) {
      const human = Array.from(room.players.values())[0];
      const used = new Set([human.monster]);
      const base = Math.max(4, human.score);
      const botScores = [
        Math.max(1, Math.round(base * 0.55)),
        Math.max(2, Math.round(base * 0.85)),
        Math.max(3, Math.round(base * 1.15) + (human.score >= 30 ? 0 : 1)),
      ];
      botScores.forEach((bScore, idx) => {
        const m = randomMonster(used);
        used.add(m);
        const botId = `bot-${idx + 1}`;
        room.players.set(botId, {
          id: botId,
          socketId: null,
          name: BOT_NAMES[idx % BOT_NAMES.length],
          monster: m,
          score: bScore,
          lastScoreTime: Date.now() + idx * 100,
          joinOrder: 100 + idx,
          streak: 0,
          wrongCount: 0,
          currentQuestion: null,
          lockedUntil: 0,
          isBot: true,
          connected: true,
        });
      });
    }

    const sorted = Array.from(room.players.values()).sort((a, b) =>
      this.outranks(a, b) ? -1 : 1
    );

    const standings: StandingEntry[] = sorted.map((p, idx) => ({
      id: p.id,
      name: p.name,
      monster: p.monster,
      score: p.score,
      form: formForScore(p.score),
      rank: idx + 1,
      isBot: p.isBot,
    }));

    room.phase = 'battle';
    room.quizEndsAt = null;
    room.standings = standings;
    room.battleState = {
      standings,
      match: {
        matchIndex: 0,
        totalMatches: Math.max(0, standings.length - 1),
        leftId: standings[standings.length - 1]?.id ?? '',
        rightId: standings[standings.length - 2]?.id ?? '',
        stage: 'order',
      },
    };
    this.broadcastRoom(room);

    // Run ladder battle timeline (matches BattleService.luau)
    const B = CONFIG.BATTLE;
    let cursor = B.ORDER_SHOW_MS;
    const n = sorted.length;

    let champion = sorted[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      const challenger = sorted[i];
      const winner = this.outranks(challenger, champion) ? challenger : champion;
      const loser = winner === challenger ? champion : challenger;
      const matchIndex = n - 1 - i;
      const totalMatches = n - 1;
      const leftId = champion.id;
      const rightId = challenger.id;

      // Intro
      room.battleTimers.push(
        setTimeout(() => {
          if (room.phase !== 'battle') return;
          room.battleState = {
            standings,
            match: { matchIndex, totalMatches, leftId, rightId, stage: 'intro' },
          };
          this.broadcastRoom(room);
        }, cursor)
      );
      cursor += B.INTRO_MS;

      // Clash
      room.battleTimers.push(
        setTimeout(() => {
          if (room.phase !== 'battle') return;
          room.battleState = {
            standings,
            match: {
              matchIndex,
              totalMatches,
              leftId,
              rightId,
              stage: 'clash',
              winnerId: winner.id,
              loserId: loser.id,
            },
          };
          this.broadcastRoom(room);
        }, cursor)
      );
      cursor += B.RUN_MS + B.CLASH_MS;

      // Outro
      room.battleTimers.push(
        setTimeout(() => {
          if (room.phase !== 'battle') return;
          room.battleState = {
            standings,
            match: {
              matchIndex,
              totalMatches,
              leftId,
              rightId,
              stage: 'outro',
              winnerId: winner.id,
              loserId: loser.id,
            },
          };
          this.broadcastRoom(room);
        }, cursor)
      );
      cursor += B.OUTRO_MS;

      champion = winner;
    }

    // Move to Results / Podium
    room.battleTimers.push(
      setTimeout(() => {
        if (room.phase !== 'battle') return;
        room.phase = 'results';
        room.battleState = null;
        this.broadcastRoom(room);
      }, cursor)
    );
  }

  getTutorReview(socket: Socket): Promise<TutorReview> | null {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx || !ctx.room.isSolo || ctx.room.phase !== 'results') return null;

    const { room } = ctx;
    if (!room.lastMistake) return null;

    room.tutorReview ??= reviewMistake(room.lastMistake.question, room.lastMistake.selectedAnswer, this.tutor);
    return room.tutorReview;
  }

  returnToLobby(socket: Socket) {
    const ctx = this.getRoomAndPlayer(socket);
    if (!ctx) return;
    if (ctx.player.id !== ctx.room.hostId) return;

    const { room } = ctx;
    this.clearTimers(room);

    // Remove bots
    for (const [id, p] of room.players) {
      if (p.isBot) room.players.delete(id);
    }
    for (const p of room.players.values()) {
      p.score = 0;
      p.streak = 0;
      p.wrongCount = 0;
      p.currentQuestion = null;
    }

    room.phase = 'lobby';
    room.lastMistake = undefined;
    room.tutorReview = undefined;
    room.quizEndsAt = null;
    room.battleState = null;
    room.standings = [];
    this.broadcastRoom(room);
  }
}
