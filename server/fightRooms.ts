import { randomInt } from 'node:crypto';
import type { Namespace, Server, Socket } from 'socket.io';
import type { MathOp } from '../shared/config';
import { DEFAULT_FIGHT_SETTINGS, FEEDBACK_MS, FIGHTERS, FIGHT_MINUTE_MS, IMPACT_MS, LOCK_MS, SLOW, validFightSetting, type FightSettings, type FighterId } from '../src/games/fight/fightConfig';
import { FIGHT_CODE, FIGHT_NAMESPACE, FIGHT_OPS, FIGHT_SIDES, type FightAttack, type FightClientEvents, type FightPair, type FightPlayer, type FightRoomReply, type FightRound, type FightServerEvents, type FightVitals, type OwnQuestion } from '../src/games/fight/fightOnlineProtocol';
import { applyHit, matchWinner, nextBackground, nextGauge, nextStreak, planMove, wrongAnswerPenalty, type Side } from '../src/games/fight/fightRules';
import { createFightQuestionGenerator, type FightQuestion } from '../src/games/fight/mathQuestions';

type FightSocket = Socket<FightClientEvents, FightServerEvents>;
type Member = FightPlayer & { socket: FightSocket };
type Combatant = { wrongAnswers: number; vitals: FightVitals; question: OwnQuestion; answer: number };
type Round = {
  id: number;
  background: number;
  settings: FightSettings;
  picks: FightPair<FighterId>;
  nextQuestion: () => FightQuestion;
  loaded: FightPair<boolean>;
  combatants: FightPair<Combatant> | null;
  deadline: number;
  pendingImpacts: number;
  timeUp: boolean;
  winner: Side | 'draw' | null;
  rematch: FightPair<boolean>;
};
type Room = {
  code: string;
  members: FightPair<Member | null>;
  ops: readonly MathOp[];
  settings: FightSettings;
  round: Round | null;
  timers: Set<ReturnType<typeof setTimeout>>;
  questionSeq: number;
};

const LOAD_TIMEOUT_MS = 180_000;
const now = () => performance.timeOrigin + performance.now();
const otherSide = (side: Side): Side => side === 0 ? 1 : 0;
const validFighter = (value: unknown): value is FighterId => typeof value === 'string' && Object.hasOwn(FIGHTERS, value);
const validOp = (value: unknown): value is MathOp => FIGHT_OPS.some((op) => op === value);

function snapshotRound(round: Round, side: Side): FightRound {
  const { id, background, settings, combatants, winner } = round;
  if (!combatants) return { id, background, settings, phase: 'loading', fighters: round.picks, loaded: round.loaded };
  const fighters: FightPair<FightVitals> = [combatants[0].vitals, combatants[1].vitals];
  if (winner !== null) return { id, background, settings, phase: 'result', fighters, winner, rematch: round.rematch };
  return { id, background, settings, phase: 'playing', fighters, deadline: round.deadline, question: combatants[side].question };
}

function publish(room: Room) {
  const player = (member: Member | null) => member && { fighter: member.fighter, ready: member.ready };
  const players: FightPair<FightPlayer | null> = [player(room.members[0]), player(room.members[1])];
  for (const side of FIGHT_SIDES) {
    room.members[side]?.socket.emit('fight:state', {
      code: room.code, side, players, ops: room.ops, settings: room.settings, round: room.round && snapshotRound(room.round, side),
    });
  }
}

function after(room: Room, delay: number, callback: () => void) {
  const timer = setTimeout(() => {
    room.timers.delete(timer);
    callback();
  }, Math.ceil(delay));
  room.timers.add(timer);
}

function clearTimers(room: Room) {
  for (const timer of room.timers) clearTimeout(timer);
  room.timers.clear();
}

function newQuestion(room: Room, round: Round) {
  const { label, choices, answer } = round.nextQuestion();
  const question: OwnQuestion = { id: ++room.questionSeq, label, choices, lockUntil: 0, feedback: null };
  return { question, answer };
}

function newCombatant(room: Room, round: Round, id: FighterId): Combatant {
  return { wrongAnswers: 0, vitals: { id, hp: round.settings.maxHp, shield: 0, gauge: 0, streak: 0 }, ...newQuestion(room, round) };
}

function impact(room: Room, round: Round, pair: FightPair<Combatant>, attack: FightAttack) {
  if (round.winner !== null) return;
  const { side, fighter, move, attackId } = attack;
  const self = pair[side].vitals;
  const enemy = pair[otherSide(side)].vitals;
  const hit = applyHit(self, enemy, move.damage, move.heal ?? 0, move.shield ?? 0, round.settings.maxHp);
  const event = {
    roundId: round.id, attackId, side, fighter, at: now(),
    damage: enemy.hp - hit.enemy.hp, absorbed: hit.absorbed,
    healed: hit.self.hp - self.hp, shielded: hit.self.shield - self.shield,
  };
  Object.assign(self, hit.self);
  Object.assign(enemy, hit.enemy);
  for (const member of room.members) member?.socket.emit('fight:impact', event);
  round.pendingImpacts--;
  round.winner = matchWinner([pair[0].vitals.hp, pair[1].vitals.hp], round.timeUp && round.pendingImpacts === 0);
  if (round.winner !== null) clearTimers(room);
  publish(room);
}

export function registerFightRooms(io: Server) {
  const namespace: Namespace<FightClientEvents, FightServerEvents> = io.of(FIGHT_NAMESPACE);
  const rooms = new Map<string, Room>();
  const membership = new Map<FightSocket, { room: Room; side: Side }>();

  function close(room: Room, reason: 'opponent-left' | 'load-timeout', leaving?: FightSocket) {
    clearTimers(room);
    rooms.delete(room.code);
    for (const member of room.members) {
      if (!member) continue;
      membership.delete(member.socket);
      if (member.socket !== leaving) member.socket.emit('fight:closed', reason);
    }
  }

  function prepareRound(room: Room, picks: FightPair<FighterId>) {
    const previous = room.round;
    const round: Round = {
      id: (previous?.id ?? 0) + 1, background: nextBackground(previous?.background ?? null), settings: room.settings,
      nextQuestion: createFightQuestionGenerator(room.ops),
      picks, loaded: [false, false], combatants: null, deadline: 0, pendingImpacts: 0, timeUp: false,
      winner: null, rematch: [false, false],
    };
    room.round = round;
    after(room, LOAD_TIMEOUT_MS, () => close(room, 'load-timeout'));
    publish(room);
  }

  namespace.on('connection', (socket) => {
    function attach(room: Room, side: Side, reply: (response: FightRoomReply) => void) {
      room.members[side] = { socket, fighter: null, ready: false };
      membership.set(socket, { room, side });
      publish(room);
      reply({ ok: true, serverNow: now() });
    }

    socket.on('fight:create', (reply) => {
      if (typeof reply !== 'function') return;
      if (membership.has(socket) || rooms.size >= 90_000) return reply({ ok: false, error: 'busy' });
      let code: string;
      do {
        code = String(randomInt(10_000, 100_000));
      } while (rooms.has(code));
      const room: Room = {
        code, members: [null, null], ops: FIGHT_OPS, settings: DEFAULT_FIGHT_SETTINGS,
        round: null, timers: new Set(), questionSeq: 0,
      };
      rooms.set(code, room);
      attach(room, 0, reply);
    });

    socket.on('fight:join', (code, reply) => {
      if (typeof reply !== 'function') return;
      if (typeof code !== 'string' || !FIGHT_CODE.test(code)) return reply({ ok: false, error: 'bad-code' });
      if (membership.has(socket)) return reply({ ok: false, error: 'busy' });
      const room = rooms.get(code);
      if (!room) return reply({ ok: false, error: 'missing' });
      if (room.members[1]) return reply({ ok: false, error: 'full' });
      attach(room, 1, reply);
    });

    socket.on('fight:clock', (reply) => {
      if (typeof reply === 'function' && membership.has(socket)) reply(now());
    });

    socket.on('fight:pick', (fighter) => {
      const entry = membership.get(socket);
      if (!entry || entry.room.round || !validFighter(fighter)) return;
      const { room, side } = entry;
      const member = room.members[side];
      if (!member || member.ready || room.members[otherSide(side)]?.fighter === fighter) return;
      member.fighter = fighter;
      publish(room);
    });

    socket.on('fight:op', (op) => {
      const entry = membership.get(socket);
      if (!entry || entry.side !== 0 || entry.room.round || !validOp(op)) return;
      const { room } = entry;
      if (room.ops.includes(op) && room.ops.length === 1) return;
      room.ops = FIGHT_OPS.filter((candidate) => candidate === op ? !room.ops.includes(candidate) : room.ops.includes(candidate));
      publish(room);
    });

    socket.on('fight:setting', (key, value) => {
      const entry = membership.get(socket);
      if (!entry || entry.side !== 0 || entry.room.round || entry.room.members[0]?.ready) return;
      if ((key !== 'maxHp' && key !== 'minutes') || !validFightSetting(key, value)) return;
      const { room } = entry;
      room.settings = { ...room.settings, [key]: value };
      publish(room);
    });

    socket.on('fight:ready', (ready) => {
      const entry = membership.get(socket);
      if (!entry || entry.room.round || typeof ready !== 'boolean') return;
      const { room, side } = entry;
      const member = room.members[side];
      if (!member?.fighter) return;
      member.ready = ready;
      const [host, guest] = room.members;
      if (host?.ready && host.fighter && guest?.ready && guest.fighter) prepareRound(room, [host.fighter, guest.fighter]);
      else publish(room);
    });

    socket.on('fight:loaded', (roundId) => {
      const entry = membership.get(socket);
      if (!entry) return;
      const { room, side } = entry;
      const round = room.round;
      if (!round || round.id !== roundId || round.combatants || round.loaded[side]) return;
      round.loaded[side] = true;
      if (round.loaded.every(Boolean)) {
        clearTimers(room);
        const pair: FightPair<Combatant> = [newCombatant(room, round, round.picks[0]), newCombatant(room, round, round.picks[1])];
        const duration = round.settings.minutes * FIGHT_MINUTE_MS;
        round.combatants = pair;
        round.deadline = now() + duration;
        // Allow hits from answers accepted just before the deadline to land.
        after(room, duration + IMPACT_MS * SLOW.ultimate, () => {
          round.timeUp = true;
          if (round.pendingImpacts > 0) return;
          round.winner = matchWinner([pair[0].vitals.hp, pair[1].vitals.hp], true);
          clearTimers(room);
          publish(room);
        });
      }
      publish(room);
    });

    socket.on('fight:answer', (questionId, index) => {
      const entry = membership.get(socket);
      if (!entry || !Number.isInteger(index)) return;
      const { room, side } = entry;
      const round = room.round;
      const pair = round?.combatants;
      const t = now();
      if (!round || !pair || round.winner !== null || t >= round.deadline) return;
      const self = pair[side];
      const question = self.question;
      if (question.id !== questionId || question.lockUntil !== 0 || index < 0 || index >= question.choices.length) return;
      if (question.choices[index] !== self.answer) {
        const penalty = wrongAnswerPenalty(self.vitals.hp, self.wrongAnswers);
        const loss = penalty.hp < self.vitals.hp ? ' (-1 HP)' : '';
        self.wrongAnswers = penalty.wrongAnswers;
        self.vitals.hp = penalty.hp;
        round.winner = matchWinner([pair[0].vitals.hp, pair[1].vitals.hp], false);
        self.vitals.streak = nextStreak(self.vitals.streak, false);
        question.lockUntil = t + LOCK_MS;
        question.feedback = { text: `ลองอีกครั้ง${loss}`, tone: 'wrong', until: question.lockUntil };
        after(room, LOCK_MS, () => {
          Object.assign(self, newQuestion(room, round));
          publish(room);
        });
      } else {
        const { id, gauge } = self.vitals;
        const streak = nextStreak(self.vitals.streak, true);
        const move = planMove(id, gauge, streak);
        Object.assign(self.vitals, { streak, gauge: nextGauge(gauge, move.kind) });
        Object.assign(self, newQuestion(room, round));
        self.question.feedback = { text: move.name, tone: 'correct', until: t + FEEDBACK_MS };
        const attack: FightAttack = { roundId: round.id, attackId: question.id, side, fighter: id, at: t, move, streak };
        for (const member of room.members) member?.socket.emit('fight:attack', attack);
        round.pendingImpacts++;
        after(room, IMPACT_MS * SLOW[move.kind], () => impact(room, round, pair, attack));
      }
      publish(room);
    });

    socket.on('fight:rematch', (roundId) => {
      const entry = membership.get(socket);
      if (!entry) return;
      const { room, side } = entry;
      const round = room.round;
      if (!round || round.id !== roundId || round.winner === null || round.rematch[side]) return;
      round.rematch[side] = true;
      if (round.rematch.every(Boolean)) prepareRound(room, round.picks);
      else publish(room);
    });

    const leave = () => {
      const entry = membership.get(socket);
      if (entry) close(entry.room, 'opponent-left', socket);
    };
    socket.on('fight:leave', leave);
    socket.on('disconnect', leave);
  });
}
