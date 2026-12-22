import { VoiceAnswers } from '../../components/VoiceAnswers';
import { useAnswerHighlight } from '../../components/useAnswerHighlight';
import { choiceLabel } from '../../voiceAnswers';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soundManager } from '../../engine/soundManager';
import { FightArena, type FightArenaHandle } from './FightArena';
import { clock, FightHudSide, SIDE_NAME, vars } from './FightDisplay';
import { FIGHTERS, FIGHT_MINUTE_MS, KEYS } from './fightConfig';
import { FightAssetLoading, useFightAssets } from './FightAssetLoading';
import type { FightAttack, FightImpact, FightRound } from './fightOnlineProtocol';
import type { Move, Side } from './fightRules';
import { formatNumber } from './mathQuestions';
import type { OnlineFightSocket } from './OnlineFight';

type Props = {
  round: FightRound;
  side: Side;
  socket: OnlineFightSocket;
  serverNow: () => number;
  onLeave: () => void;
};

export function OnlineFightBattle({ round, side, socket, serverNow, onLeave }: Props) {
  const arena = useRef<FightArenaHandle>(null);
  const animations = useRef<(FightAttack | FightImpact)[]>([]);
  const moves = useRef(new Map<number, Move>());
  const shakeTimer = useRef<number>();
  const [shaking, setShaking] = useState(false);
  const [healedAt, setHealedAt] = useState<[number, number]>([0, 0]);
  const [now, setNow] = useState(serverNow);
  const [submitted, setSubmitted] = useState<number>();
  const serverClock = useRef(serverNow);
  serverClock.current = serverNow;
  const playing = round.phase === 'playing';
  const winner = round.phase === 'result' ? round.winner : null;
  const first = round.phase === 'loading' ? round.fighters[0] : null;
  const second = round.phase === 'loading' ? round.fighters[1] : null;
  const assets = useFightAssets(first ?? undefined, second ?? undefined, round.background);

  function playAnimations() {
    const view = arena.current;
    if (!view) return;
    for (const event of animations.current.splice(0)) {
      const elapsed = Math.max(0, serverClock.current() - event.at);
      const startedAt = performance.now() - elapsed;
      if ('move' in event) {
        moves.current.set(event.attackId, event.move);
        view.play(event.side, event.fighter, event.move, startedAt);
        if (event.side === side) soundManager.playCorrect(event.streak);
        soundManager.playAttack(event.move.sfx, event.move.kind === 'ultimate' ? 3 : 2);
        continue;
      }
      const move = moves.current.get(event.attackId);
      if (!move) continue;
      moves.current.delete(event.attackId);
      view.impact(event.side, event.fighter, move, event.damage, event.absorbed, event.healed, event.shielded, startedAt);
      soundManager.playImpact(move.kind === 'basic' ? 1 : 2);
      if (event.healed > 0) setHealedAt((previous) => event.side === 0 ? [event.at, previous[1]] : [previous[0], event.at]);
    }
  }

  useLayoutEffect(() => {
    function animate(event: FightAttack | FightImpact) {
      if (event.roundId !== round.id) return;
      animations.current.push(event);
      playAnimations();
    }
    socket.on('fight:attack', animate);
    socket.on('fight:impact', animate);
    return () => {
      socket.off('fight:attack', animate);
      socket.off('fight:impact', animate);
    };
  }, [socket, round.id, side]);

  useLayoutEffect(() => {
    if (playing) playAnimations();
  }, [playing]);

  useEffect(() => {
    if (assets.ready && socket.connected) socket.emit('fight:loaded', round.id);
  }, [socket, assets.ready, round.id]);

  useEffect(() => {
    if (!playing) return;
    const tick = () => setNow(serverClock.current());
    tick();
    soundManager.startMatchMusic('fight');
    const timer = window.setInterval(tick, 100);
    return () => {
      window.clearInterval(timer);
      soundManager.stopMusic();
    };
  }, [playing]);

  useEffect(() => {
    if (winner === 'draw') soundManager.playTugDraw();
    else if (winner !== null) soundManager.playBattleWin();
  }, [winner]);

  const wrongQuestion = round.phase === 'playing' && round.question.feedback?.tone === 'wrong' ? round.question.id : null;
  useEffect(() => {
    if (wrongQuestion !== null) soundManager.playWrong();
  }, [wrongQuestion]);

  useEffect(() => () => window.clearTimeout(shakeTimer.current), []);

  function shake() {
    window.clearTimeout(shakeTimer.current);
    setShaking(true);
    shakeTimer.current = window.setTimeout(() => setShaking(false), 300);
  }

  const incoming = round.phase === 'playing' && !round.exhausted ? round.question : null;
  const { selected, highlight } = useAnswerHighlight<NonNullable<typeof incoming>>(!!incoming);
  const question = selected[side]?.question ?? incoming;
  const deadline = round.phase === 'playing' ? round.deadline : 0;
  const disabled = !question || now >= deadline || question.lockUntil !== 0 || submitted === question.id;

  function answer(index: number) {
    if (!question || disabled || serverClock.current() >= deadline || !socket.connected) return;
    setSubmitted(question.id);
    highlight(side, question, index);
    socket.emit('fight:answer', question.id, index);
  }

  useEffect(() => {
    if (disabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = KEYS[0].indexOf(event.key.toLowerCase());
      if (key >= 0) answer(key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, question, deadline, socket]);

  if (round.phase === 'loading') return <FightAssetLoading {...assets} />;

  const [a, b] = round.fighters;
  const { maxHp, minutes } = round.settings;
  const remaining = Math.max(0, Math.min(minutes * FIGHT_MINUTE_MS, deadline - now));
  const ko = a.hp === 0 || b.hp === 0;
  const feedback = question?.feedback && now < question.feedback.until ? question.feedback : null;
  const me = round.fighters[side];

  return (
    <>
      <div className="fight-hud">
        <FightHudSide side={0} fighter={a} maxHp={maxHp} healing={now < healedAt[0] + 800} />
        <div className="fight-timer" aria-label={round.exhausted ? 'โจทย์หมด' : playing ? `เวลาเหลือ ${clock(remaining)}` : 'จบการดวล'}>
          {round.exhausted ? 'โจทย์หมด' : playing ? clock(remaining) : ko ? 'KO' : '0:00'}
        </div>
        <FightHudSide side={1} fighter={b} maxHp={maxHp} healing={now < healedAt[1] + 800} />
      </div>
      <div className={`fight-stage${shaking ? ' fight-shake' : ''}`}>
        <div className="fight-canvas-wrap">
          <FightArena ref={arena} background={round.background} fighters={[a.id, b.id]}
            streak={[a.streak, b.streak]} shields={[a.shield, b.shield]} onShake={shake} />
        </div>
        {question && (
          <section className="fight-panel fight-online-panel" style={vars(FIGHTERS[me.id].color)} aria-label={`แผง${SIDE_NAME[side]}`}>
            <h2>{SIDE_NAME[side]} (คุณ) · คอมโบ {me.streak}</h2>
            <VoiceAnswers
              english={round.settings.mode === 'english'}
              questions={[0, 1].map(player => player === side && !disabled ? question : null)}
              onAnswer={(_, index) => answer(index)}
            />
            <h3 className="fight-question">{question.label}</h3>
            <div className="tug-answers">
              {question.choices.map((choice, i) => (
                <button type="button" key={choice} data-selected={selected[side]?.index === i}
                  disabled={disabled} onClick={() => answer(i)} aria-keyshortcuts={KEYS[0][i]}>
                {choiceLabel(i, round.settings.mode === 'english')} {question.choiceLabels?.[i] ?? formatNumber(choice)}
                </button>
              ))}
            </div>
            <p className={`tug-feedback${feedback ? ` tug-feedback-${feedback.tone}` : ''}`} role="status">
              {feedback?.text ?? ''}
            </p>
          </section>
        )}
        {round.phase === 'result' && (
          <div className="fight-overlay" role="dialog" aria-label="ผลการดวล">
            <div className="fight-result">
              <h2>{round.winner === 'draw' ? 'เสมอ' : `${FIGHTERS[round.fighters[round.winner].id].name} ชนะ`}</h2>
              <p>{round.winner === 'draw' ? 'HP เท่ากัน' : SIDE_NAME[round.winner]} · {round.exhausted ? 'โจทย์หมด' : ko ? 'KO' : 'หมดเวลา'}</p>
              <div className="fight-actions">
                <button type="button" className="fight-start" disabled={round.rematch[side]} onClick={() => socket.emit('fight:rematch', round.id)}>
                  {round.rematch[side] ? 'รออีกฝ่ายกดดวลใหม่' : 'ดวลใหม่'}
                </button>
                <button type="button" className="btn-ghost" onClick={onLeave}>ออกจากห้อง</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
