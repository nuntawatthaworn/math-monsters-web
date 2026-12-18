import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { FIGHTER_IDS, FIGHT_MINUTE_MS } from '../src/games/fight/fightConfig';
import { FIGHT_CODE, FIGHT_NAMESPACE, type FightClientEvents, type FightRoom, type FightServerEvents, type OwnQuestion } from '../src/games/fight/fightOnlineProtocol';
import { planMove } from '../src/games/fight/fightRules';
import { registerFightRooms } from './fightRooms';

type Client = Socket<FightServerEvents, FightClientEvents>;
type Phase = NonNullable<FightRoom['round']>['phase'];
type State<P extends Phase> = FightRoom & { round: Extract<NonNullable<FightRoom['round']>, { phase: P }> };

function track(socket: Client) {
  let current: FightRoom;
  const states: FightRoom[] = [];
  socket.on('fight:state', (state) => { current = state; states.push(state); });
  function wait(predicate: (state: FightRoom) => boolean, timeout = 5000): Promise<FightRoom> {
    if (current && predicate(current)) return Promise.resolve(current);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.off('fight:state', check);
        reject(new Error(`No matching fight state. Latest phase: ${current?.round?.phase ?? 'lobby'}`));
      }, timeout);
      function check(state: FightRoom) {
        if (!predicate(state)) return;
        clearTimeout(timer);
        socket.off('fight:state', check);
        resolve(state);
      }
      socket.on('fight:state', check);
    });
  }
  function phase<P extends Phase>(name: P, condition: (state: State<P>) => boolean = () => true, timeout?: number) {
    return wait((state) => state.round?.phase === name && condition(state as State<P>), timeout) as Promise<State<P>>;
  }
  return { states, wait, phase };
}

function correctIndex(question: OwnQuestion) {
  const [a, b] = (question.label.match(/[\d,]+/g) ?? []).map((number) => Number(number.replaceAll(',', '')));
  const index = question.choices.indexOf(a + b); // Host selects addition only.
  assert(index >= 0);
  return index;
}

function rosterId(id: string) {
  const fighter = FIGHTER_IDS.find((candidate) => candidate === id);
  assert.ok(fighter, `Missing fighter in online roster: ${id}`);
  return fighter;
}

async function run() {
  const http = createServer();
  const server = new Server(http);
  registerFightRooms(server as unknown as Parameters<typeof registerFightRooms>[0]); // socket.io stand-in; file is removed with socket.io
  http.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const address = http.address();
  assert(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}${FIGHT_NAMESPACE}`;
  const clients: Client[] = [];
  async function connect() {
    const client: Client = io(url, { autoConnect: false, forceNew: true, reconnection: false, timeout: 5000 });
    clients.push(client);
    await new Promise<void>((resolve, reject) => {
      client.once('connect', resolve);
      client.once('connect_error', reject);
      client.connect();
    });
    return client;
  }

  try {
    const host = await connect();
    const guest = await connect();
    const hostView = track(host);
    const guestView = track(guest);
    const attackerMoves: unknown[] = [];
    const defenderMoves: unknown[] = [];
    host.on('fight:attack', (attack) => attackerMoves.push(attack));
    guest.on('fight:attack', (attack) => defenderMoves.push(attack));
    host.on('fight:impact', (hit) => attackerMoves.push(hit));
    guest.on('fight:impact', (hit) => defenderMoves.push(hit));
    assert.deepEqual(await guest.timeout(5000).emitWithAck('fight:join', 'bad'), { ok: false, error: 'bad-code' });
    assert.equal((await host.timeout(5000).emitWithAck('fight:create')).ok, true);
    const lobby = await hostView.wait((state) => state.side === 0);
    assert.match(lobby.code, FIGHT_CODE);
    assert.deepEqual(lobby.settings, { maxHp: 200, minutes: 2 });
    assert.equal((await guest.timeout(5000).emitWithAck('fight:join', lobby.code)).ok, true);
    await guestView.wait((state) => state.side === 1);
    const third = await connect();
    assert.deepEqual(await third.timeout(5000).emitWithAck('fight:join', lobby.code), { ok: false, error: 'full' });
    const solar = rosterId('solar-dragon-knight');
    const forge = rosterId('forge-automaton');
    const storm = rosterId('storm-automaton');
    const lunar = rosterId('lunar-dragon-mage');
    host.emit('fight:pick', solar);
    guest.emit('fight:pick', forge);
    await guestView.wait(({ players }) => players[0]?.fighter === solar && players[1]?.fighter === forge);
    host.emit('fight:pick', storm);
    guest.emit('fight:pick', lunar);
    await hostView.wait(({ players }) => players[0]?.fighter === storm && players[1]?.fighter === lunar);
    host.emit('fight:pick', 'moon-blade');
    guest.emit('fight:pick', 'knight-of-night');
    guest.emit('fight:op', 'add');
    guest.emit('fight:setting', 'minutes', 10);
    for (const op of ['sub', 'mul', 'div'] as const) host.emit('fight:op', op);
    await guestView.wait(({ players, ops }) => players[0]?.fighter === 'moon-blade' && players[1]?.fighter === 'knight-of-night' && ops.join() === 'add');
    const settings = { maxHp: 215, minutes: process.argv.includes('--wait-for-timeout') ? 1 : 4 };
    host.emit('fight:setting', 'maxHp', settings.maxHp);
    await guestView.wait(({ settings: current }) => current.maxHp === settings.maxHp && current.minutes === 2);
    host.emit('fight:setting', 'maxHp', 0);
    host.emit('fight:setting', 'minutes', settings.minutes);
    await guestView.wait(({ settings: current }) => current.minutes === settings.minutes);
    host.emit('fight:ready', true);
    await guestView.wait((state) => state.players[0]?.ready === true && state.round === null);
    guest.emit('fight:ready', true);
    const loading = await hostView.phase('loading');
    const roundId = loading.round.id;
    assert.deepEqual(loading.round.settings, settings);
    host.emit('fight:loaded', roundId);
    await hostView.phase('loading', ({ round }) => round.loaded[0] && !round.loaded[1]);
    const loadedAt = performance.timeOrigin + performance.now();
    guest.emit('fight:loaded', roundId);
    let { round } = await hostView.phase('playing');
    const other = await guestView.phase('playing');
    assert.equal(round.deadline, other.round.deadline);
    assert(round.deadline - loadedAt >= settings.minutes * FIGHT_MINUTE_MS);
    assert(round.deadline - loadedAt < settings.minutes * FIGHT_MINUTE_MS + 5000);
    assert(round.fighters.every(({ hp }) => hp === settings.maxHp));
    assert.equal(round.background, other.round.background);
    assert.notEqual(round.question.id, other.round.question.id);

    // The guest cannot answer the host's question. Duplicate submissions count once.
    guest.emit('fight:answer', round.question.id, correctIndex(round.question));
    const initialQuestion = round.question;
    host.emit('fight:answer', initialQuestion.id, (correctIndex(initialQuestion) + 1) % 4);
    await hostView.phase('playing', ({ round }) => round.question.feedback?.tone === 'wrong');
    host.emit('fight:answer', initialQuestion.id, correctIndex(initialQuestion));
    ({ round } = await hostView.phase('playing', ({ round }) => round.question.id !== initialQuestion.id));
    assert.equal(round.fighters[0].gauge, 0);
    let damage = 0;
    for (let streak = 1; damage < settings.maxHp; streak++) {
      const { question } = round;
      damage += planMove('moon-blade', round.fighters[0].gauge, streak).damage;
      const index = correctIndex(question);
      host.emit('fight:answer', question.id, index);
      host.emit('fight:answer', question.id, index);
      ({ round } = await hostView.phase('playing', ({ round }) => round.fighters[0].streak === streak));
    }
    const result = await hostView.phase('result');
    const guestResult = await guestView.phase('result');
    assert.equal(result.round.winner, 0);
    assert.equal(result.round.fighters[1].hp, 0);
    assert.equal(result.round.fighters[1].streak, 0);
    assert.deepEqual(result.round, guestResult.round);
    assert(attackerMoves.length > 8);
    assert.deepEqual(attackerMoves, defenderMoves);
    const questions = new Map<number, string>();
    for (const view of [hostView, guestView]) {
      for (const { round } of view.states) {
        if (round?.phase !== 'playing') continue;
        assert.deepEqual(Object.keys(round.question).sort(), ['choices', 'feedback', 'id', 'label', 'lockUntil']);
        const operands = round.question.label.match(/[\d,]+/g) ?? [];
        questions.set(round.question.id, operands.sort().join(':'));
        for (const fighter of round.fighters) assert(!('question' in fighter) && !('answer' in fighter));
      }
    }
    assert.equal(new Set(questions.values()).size, questions.size);
    host.emit('fight:rematch', roundId);
    await guestView.phase('result', ({ round }) => round.rematch[0]);
    guest.emit('fight:rematch', roundId);
    const rematch = await guestView.phase('loading');
    assert.equal(rematch.code, lobby.code);
    assert.notEqual(rematch.round.id, roundId);
    assert.notEqual(rematch.round.background, loading.round.background);
    host.emit('fight:loaded', rematch.round.id);
    guest.emit('fight:loaded', rematch.round.id);
    const fresh = await hostView.phase('playing');
    assert.deepEqual(fresh.round.settings, settings);
    assert(fresh.round.fighters.every(({ hp, gauge, streak }) => hp === settings.maxHp && gauge === 0 && streak === 0));
    if (process.argv.includes('--wait-for-timeout')) {
      console.log('Checking the full match clock…');
      const results = await Promise.all([hostView, guestView].map((view) =>
        view.phase('result', ({ round }) => round.id === rematch.round.id, settings.minutes * FIGHT_MINUTE_MS + 10_000)));
      assert(results.every(({ round }) => round.winner === 'draw'));
    }
    const closed = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Host did not receive the close notification')), 5000);
      host.once('fight:closed', (reason) => {
        clearTimeout(timer);
        resolve(reason);
      });
    });
    guest.disconnect();
    assert.equal(await closed, 'opponent-left');
    assert.deepEqual(await third.timeout(5000).emitWithAck('fight:join', lobby.code), { ok: false, error: 'missing' });
    console.log('Online fight assertions passed');
  } finally {
    for (const client of clients) client.disconnect();
    await server.close();
  }
}

void run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
