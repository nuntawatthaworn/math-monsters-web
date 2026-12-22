import { VoiceAnswers } from '../../components/VoiceAnswers';
import { useAnswerHighlight } from '../../components/useAnswerHighlight';
import { choiceLabel } from '../../voiceAnswers';
import { useEffect, useRef, useState, type FC } from 'react';
import { useMusic } from '../../engine/useMusic';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../../engine/soundManager';
import { FullscreenButton } from '../../components/FullscreenButton';
import { useIsAdmin } from '../../data/adminContext';
import type { MathOp } from '../../../shared/config';
import '../tug-of-war/tug-of-war.css';
import './fight.css';
import { FightArena, type FightArenaHandle } from './FightArena';
import { FightAssetLoading, useFightAssets } from './FightAssetLoading';
import { BACKGROUND_COUNT, DEFAULT_FIGHT_SETTINGS, FEEDBACK_MS, FIGHTERS, FIGHTER_IDS, FIGHT_MINUTE_MS, IMPACT_MS, KEYS, LOCK_MS, SLOW, missingFightSetting, type FightSettings, type FightSettingsDraft, type FighterId } from './fightConfig';
import { applyHit, matchWinner, nextBackground, nextGauge, nextStreak, planMove, wrongAnswerPenalty, type Move, type Side } from './fightRules';
import { createFightQuestionGenerator, formatNumber, type FightQuestion } from './mathQuestions';
import { ALL_ENGLISH_TOPICS, createEnglishQuestionGenerator, type EnglishQuestion } from './englishQuestions';
import { SkillPreview } from './SkillPreview';
import { clock, FightHudSide, SIDE_NAME, vars } from './FightDisplay';
import { OnlineFight } from './OnlineFight';
import { FightSettingsControls } from './FightSettingsControls';
import { FightSetup } from './FightSetup';
import { FIGHT_OPS } from './fightOnlineProtocol';
type GameQuestion = FightQuestion | EnglishQuestion;

type Combatant = {
  id: FighterId;
  hp: number;
  shield: number;
  gauge: number;
  streak: number;
  question: GameQuestion;
  lockUntil: number;
  /** ตอบผิดแล้ว: โจทย์เดิมค้างไว้จนล็อกหมด แล้วค่อยเปลี่ยนเป็นข้อใหม่ */
  refresh: boolean;
  feedback: string;
  tone?: 'correct' | 'wrong';
  feedbackUntil: number;
};
type Match = {
  id: number;
  background: number;
  fighters: [Combatant, Combatant];
  nextQuestion: () => GameQuestion | null;
  maxHp: number;
  deadline: number;
  exhausted: boolean;
  pendingImpacts: number;
  winner: Side | 'draw' | null;
};
type PendingRound = { ids: [FighterId, FighterId]; background: number; settings: FightSettings; ops: readonly MathOp[] };

function correctAnswerText(question: GameQuestion): string {
  if (question.choiceLabels) return question.choiceLabels[question.answerIndex] ?? '';
  return formatNumber('answer' in question ? question.answer : question.choices[question.answerIndex]);
}

const newCombatant = (id: FighterId, question: GameQuestion, maxHp: number): Combatant => ({
  id, hp: maxHp, shield: 0, gauge: 0, streak: 0, question, lockUntil: 0, refresh: false, feedback: '', feedbackUntil: 0,
});
const patchFighter = (m: Match, side: Side, patch: Partial<Combatant>): Match => {
  const fighters: [Combatant, Combatant] = [m.fighters[0], m.fighters[1]];
  fighters[side] = { ...fighters[side], ...patch };
  return { ...m, fighters };
};
const LocalFight: FC<{ onExit: () => void }> = ({ onExit }) => {
  const [picks, setPicks] = useState<[FighterId | null, FighterId | null]>([null, null]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isAdmin = useIsAdmin();
  const canPreview = import.meta.env.DEV || isAdmin;
  const [notice, setNotice] = useState('');
  const [settings, setSettings] = useState<FightSettingsDraft & { ops: readonly MathOp[] }>({ ...DEFAULT_FIGHT_SETTINGS, ops: FIGHT_OPS });
  const { ops } = settings;
  const startHelp = missingFightSetting(settings, ops, picks.filter(Boolean).length);
  const [match, setMatchState] = useState<Match | null>(null);
  const [pendingRound, setPendingRound] = useState<PendingRound | null>(null);
  const assets = useFightAssets(pendingRound?.ids[0], pendingRound?.ids[1], pendingRound?.background);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => soundManager.isMuted());
  const [shaking, setShaking] = useState(false);
  const [healUntil, setHealUntil] = useState<[number, number]>([0, 0]);
  const matchRef = useRef<Match | null>(null);
  const matchSeq = useRef(0);
  const lastBackground = useRef<number | null>(null);
  const arenaRef = useRef<FightArenaHandle>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const live = match !== null && match.winner === null;
  const { selected, highlight } = useAnswerHighlight<GameQuestion>(live);
  const winner = match?.winner ?? null;

  // ทุกการเปลี่ยนแปลงผ่าน commit เพื่อให้ matchRef (ใช้ใน timer และ keyboard) ตรงกับหน้าจอเสมอ
  function commit(next: Match | null) {
    matchRef.current = next;
    setMatchState(next);
  }

  function chooseFighters() {
    commit(null);
    setPicks([null, null]);
    setNotice('');
  }

  function start(ids: [FighterId, FighterId]) {
    const { maxHp, minutes } = settings;
    if (maxHp === null || minutes === null || startHelp) return;
    soundManager.unlock();
    const background = nextBackground(lastBackground.current);
    commit(null);
    setPendingRound({ ids, background, settings: { maxHp, minutes, mode: settings.mode, englishTopics: settings.englishTopics }, ops });
  }

  useEffect(() => {
    if (!pendingRound || !assets.ready) return;
    const { ids, background, settings: { maxHp, minutes, mode, englishTopics }, ops } = pendingRound;
    const nextQuestion = mode === 'english' ? createEnglishQuestionGenerator(englishTopics).next : createFightQuestionGenerator(ops);
    const first = nextQuestion();
    const second = nextQuestion();
    setPendingRound(null);
    if (!first || !second) {
      setNotice('เริ่มศึกไม่ได้ เพราะมีโจทย์ไม่เพียงพอ');
      return;
    }
    const fighters: Match['fighters'] = [newCombatant(ids[0], first, maxHp), newCombatant(ids[1], second, maxHp)];
    const t = Date.now();
    lastBackground.current = background;
    setNow(t);
    setShaking(false);
    setHealUntil([0, 0]);
    commit({
      id: ++matchSeq.current, background, fighters, nextQuestion, maxHp, deadline: t + minutes * FIGHT_MINUTE_MS,
      exhausted: false, pendingImpacts: 0, winner: null,
    });
  }, [pendingRound, assets.ready]);

  // ออกจากหน้า: timer ท่าที่ค้างอยู่ต้องไม่ทำงานต่อ
  useEffect(() => () => { matchRef.current = null; }, []);

  function answer(side: Side, value: number) {
    const m = matchRef.current;
    const t = Date.now();
    if (!m || m.winner !== null || m.exhausted || t >= m.deadline) return;
    const c = m.fighters[side];
    if (t < c.lockUntil || selected[side]) return;
    highlight(side, c.question, value);

    if (value !== c.question.answerIndex) {
      soundManager.playWrong();
      const remainingHp = wrongAnswerPenalty(c.hp);
      const loss = ` (-${c.hp - remainingHp} HP)`;
      const [a, b] = m.fighters;
      const hp = [side === 0 ? remainingHp : a.hp, side === 1 ? remainingHp : b.hp] as const;
      const nextQuestion = m.nextQuestion();
      const exhausted = nextQuestion === null;
      const next = patchFighter({
        ...m,
        exhausted,
        winner: matchWinner(hp, exhausted),
      }, side, {
        hp: remainingHp,
        streak: 0,
        refresh: false,
        lockUntil: 0,
        question: nextQuestion ?? c.question,
        feedback: `ผิด — เฉลย: ${correctAnswerText(c.question)}${loss}`,
        tone: 'wrong',
        feedbackUntil: t + LOCK_MS,
      });
      commit(next);
      setNow(t);
      return;
    }

    const streak = nextStreak(c.streak, true);
    const move = planMove(c.id, c.gauge, streak);
    soundManager.playCorrect(streak);
    soundManager.playAttack(move.sfx, move.kind === 'ultimate' ? 3 : 2);
    arenaRef.current?.play(side, c.id, move);
    const question = m.nextQuestion();
    commit(patchFighter({ ...m, exhausted: question === null, pendingImpacts: m.pendingImpacts + 1 }, side, {
      streak,
      gauge: nextGauge(c.gauge, move.kind),
      question: question ?? c.question,
      feedback: move.name,
      tone: 'correct',
      feedbackUntil: t + FEEDBACK_MS,
    }));
    setNow(t);
    window.setTimeout(() => impact(m.id, side, move), IMPACT_MS * SLOW[move.kind]);
  }

  function impact(id: number, attacker: Side, move: Move) {
    const m = matchRef.current;
    const t = Date.now();
    if (!m || m.id !== id || m.winner !== null) return; // ตอบก่อนหมดเวลาแล้ว ดาเมจต้องเข้า
    const defender: Side = attacker === 0 ? 1 : 0;
    const before = m.fighters[attacker];
    const { self, enemy, absorbed } = applyHit(before, m.fighters[defender], move.damage, move.heal ?? 0, move.shield ?? 0, m.maxHp);
    let next = patchFighter(patchFighter(m, attacker, self), defender, enemy);
    const pendingImpacts = m.pendingImpacts - 1;
    next = { ...next, pendingImpacts, winner: m.exhausted && pendingImpacts > 0
      ? null
      : matchWinner([next.fighters[0].hp, next.fighters[1].hp], m.exhausted) };
    soundManager.playImpact(move.kind === 'basic' ? 1 : 2);
    const healed = self.hp - before.hp;
    arenaRef.current?.impact(attacker, before.id, move, m.fighters[defender].hp - enemy.hp, absorbed, healed, self.shield - before.shield);
    if (healed > 0) setHealUntil((prev) => attacker === 0 ? [t + 800, prev[1]] : [prev[0], t + 800]);
    commit(next);
  }

  function tickClock() {
    const m = matchRef.current;
    if (!m || m.winner !== null) return;
    const t = Date.now();
    let next = m;
    if (!m.exhausted && t < m.deadline) {
      for (const side of [0, 1] as const) {
        const fighter = m.fighters[side];
        if (fighter.refresh && t >= fighter.lockUntil) {
          const question = 'topic' in fighter.question ? fighter.question : m.nextQuestion() ?? fighter.question;
          next = patchFighter(next, side, { question, refresh: false, feedback: '', tone: undefined, feedbackUntil: 0 });
        }
      }
    }
    // รอท่าที่ปล่อยช่วงท้ายกระทบก่อนตัดสิน
    if (!m.exhausted && t >= m.deadline + IMPACT_MS * SLOW.ultimate) {
      next = { ...next, winner: matchWinner([m.fighters[0].hp, m.fighters[1].hp], true) };
    }
    if (next !== m) commit(next);
    setNow(t);
  }

  useMusic(match === null ? 'select' : null);

  useEffect(() => {
    if (!live) return;
    soundManager.startMatchMusic('fight');
    const tick = window.setInterval(tickClock, 100);
    return () => {
      window.clearInterval(tick);
      soundManager.stopMusic();
    };
  }, [live]);

  useEffect(() => {
    if (winner === 'draw') soundManager.playTugDraw();
    else if (winner !== null) soundManager.playBattleWin();
  }, [winner]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      KEYS.forEach((keys, side) => {
        const index = keys.indexOf(key);
        if (index >= 0 && matchRef.current?.fighters[side].question.choices[index] !== undefined) answer(side as Side, index);
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const onShake = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 300);
  };

  const toggleMute = () => setMuted(soundManager.toggleMute());
  const topBar = (
    <div className="fight-top">
      <div className="fight-top-navigation">
        <button type="button" className="icon-pill" onClick={onExit}>
          <ArrowLeft size={16} aria-hidden="true" />
          เมนู
        </button>
        {live && <button type="button" className="icon-pill" onClick={chooseFighters}>เลือกตัวละคร</button>}
      </div>
      {live && !match.exhausted && (
        <VoiceAnswers
          english={settings.mode === 'english'}
          questions={match.fighters.map((c, side) => selected[side] || now < c.lockUntil ? null : c.question)}
          onAnswer={(team, index) => answer(team === 1 ? 0 : 1, index)}
        />
      )}
      <div className="fight-top-actions">
        <button type="button" className="icon-pill" onClick={toggleMute} aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'} aria-pressed={muted}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <FullscreenButton targetRef={shellRef} className="icon-pill" withIcon />
      </div>
    </div>
  );

  if (pendingRound) {
    return (
      <main className="fight-game" ref={shellRef}>
        {topBar}
        <FightAssetLoading {...assets} />
      </main>
    );
  }

  if (!match && canPreview && previewOpen) {
    return (
      <main className="fight-game" ref={shellRef}>
        <SkillPreview backgroundCount={BACKGROUND_COUNT} onBack={() => setPreviewOpen(false)} />
      </main>
    );
  }

  if (!match) {
    const [p1, p2] = picks;
    const current: Side | null = p1 === null ? 0 : p2 === null ? 1 : null;
    const pickCard = (id: FighterId) => {
      if (picks.includes(id)) {
        setNotice('ถูกเลือกไปแล้ว');
        return;
      }
      if (current === null) return;
      setNotice('');
      setPicks((prev) => {
        if (prev.includes(id)) return prev;
        if (prev[0] === null) return [id, prev[1]];
        if (prev[1] === null) return [prev[0], id];
        return prev;
      });
    };
    const randomPick = () => {
      if (current === null) return;
      const free = FIGHTER_IDS.filter((id) => !picks.includes(id));
      pickCard(free[Math.floor(Math.random() * free.length)]);
    };

    return (
      <main className="fight-game fight-setup-shell" ref={shellRef}>
        {topBar}
        <FightSetup
          selected={picks}
          onPick={pickCard}
          showMoves
          slots={([0, 1] as const).map((side) => {
            const id = picks[side];
            return (
              <button
                type="button"
                key={side}
                className="fight-slot"
                data-active={current === side}
                style={vars(id ? FIGHTERS[id].color : '#4a3a70')}
                disabled={id === null}
                onClick={() => {
                  setNotice('');
                  setPicks((prev) => (side === 0 ? [null, prev[1]] : [prev[0], null]));
                }}
                aria-label={id ? `${SIDE_NAME[side]} ${FIGHTERS[id].name} กดเพื่อเลือกใหม่` : `${SIDE_NAME[side]} ยังไม่เลือก`}
              >
                <span>{SIDE_NAME[side]}</span>
                <strong>{id ? FIGHTERS[id].name : current === side ? 'เลือกตัวละคร' : 'ยังไม่เลือก'}</strong>
                {id && <small>เลือกใหม่</small>}
              </button>
            );
          })}
          tools={<>
            <button type="button" className="btn-ghost" disabled={current === null} onClick={randomPick}>สุ่ม</button>
            {canPreview && <button type="button" className="btn-ghost" onClick={() => setPreviewOpen(true)}>ทดลองดูสกิล</button>}
          </>}
          settings={<FightSettingsControls values={settings} ops={ops} onToggleOp={(op) => setSettings((prev) => ({
            ...prev, ops: FIGHT_OPS.filter((candidate) => prev.ops.includes(candidate) !== (candidate === op)),
          }))} onChange={(key, value) => setSettings((prev) => {
            if (key === 'mode') {
              return prev.mode === value ? prev : { ...prev, mode: value, ops: FIGHT_OPS, englishTopics: ALL_ENGLISH_TOPICS };
            }
            return { ...prev, [key]: value };
          })} />}
          actions={<>
            <button type="button" className="fight-start" disabled={startHelp !== null} aria-describedby="fight-start-help"
              onClick={() => { if (p1 && p2) start([p1, p2]); }}>เริ่มศึก</button>
            <p id="fight-start-help" className="fight-notice" role="status">{notice || startHelp}</p>
          </>}
        />
      </main>
    );
  }

  const [a, b] = match.fighters;
  const remaining = Math.max(0, match.deadline - now);
  const ko = match.fighters.some((c) => c.hp <= 0);

  const panel = (side: Side) => {
    const c = match.fighters[side];
    const f = FIGHTERS[c.id];
    const question = selected[side]?.question ?? c.question;
    const locked = !!selected[side] || now < c.lockUntil;
    const showing = now < c.feedbackUntil && c.tone !== undefined;
    return (
      <section className="fight-panel" style={vars(f.color)} aria-label={`แผง${SIDE_NAME[side]}`}>
        <h2>{SIDE_NAME[side]} · คอมโบ {c.streak}</h2>
        {live && !match.exhausted && (
          <>
            <h3 className="fight-question">{question.label}</h3>
            <div className="tug-answers">
              {question.choices.map((choice, i) => (
                <button
                  type="button"
                  key={choice}
                  data-selected={selected[side]?.index === i}
                  disabled={locked}
                  onClick={() => answer(side, i)}
                  aria-keyshortcuts={KEYS[side][i]}
                >
                  {choiceLabel(i, settings.mode === 'english')} {question.choiceLabels?.[i] ?? formatNumber(choice)}
                </button>
              ))}
            </div>
          </>
        )}
        <p className={`tug-feedback${showing ? ` tug-feedback-${c.tone}` : ''}`} role="status">{showing ? c.feedback : ''}</p>
      </section>
    );
  };

  return (
    <main className="fight-game" ref={shellRef}>
      {topBar}
      <div className="fight-hud">
        <FightHudSide side={0} fighter={match.fighters[0]} maxHp={match.maxHp} healing={now < healUntil[0]} />
        <div className="fight-timer" aria-label={match.exhausted ? 'โจทย์หมด' : `เวลาเหลือ ${clock(remaining)}`}>
          {match.exhausted ? 'โจทย์หมด' : clock(remaining)}
        </div>
        <FightHudSide side={1} fighter={match.fighters[1]} maxHp={match.maxHp} healing={now < healUntil[1]} />
      </div>

      <div className={`fight-stage${shaking ? ' fight-shake' : ''}`}>
        <div className="fight-canvas-wrap">
          <FightArena ref={arenaRef} background={match.background} fighters={[a.id, b.id]} streak={[a.streak, b.streak]} shields={[a.shield, b.shield]} onShake={onShake} />
        </div>
        <div className="fight-panels">
          {panel(0)}
          {panel(1)}
        </div>

        {winner !== null && (
          <div className="fight-overlay" role="dialog" aria-label="ผลการดวล">
            <div className="fight-result">
              <h2>{winner === 'draw' ? 'เสมอ' : `${FIGHTERS[match.fighters[winner].id].name} ชนะ`}</h2>
              <p>
                {winner === 'draw' ? 'HP เท่ากัน' : SIDE_NAME[winner]} · {match.exhausted ? 'โจทย์หมด' : ko ? 'KO' : 'หมดเวลา'}
              </p>
              <div className="fight-actions">
                <button type="button" className="fight-start" onClick={() => start([a.id, b.id])}>ดวลอีกครั้ง</button>
                <button type="button" className="btn-ghost" onClick={chooseFighters}>เลือกตัวละครใหม่</button>
                <button type="button" className="btn-ghost" onClick={onExit}>กลับ</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export const FightGame: FC<{ onExit: () => void }> = ({ onExit }) => {
  const [local, setLocal] = useState(false);

  return local
    ? <LocalFight onExit={() => setLocal(false)} />
    : <OnlineFight onExit={onExit} onLocal={() => setLocal(true)} />;
};
