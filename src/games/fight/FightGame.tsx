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
import { BACKGROUND_COUNT, BASIC_DAMAGE, DEFAULT_FIGHT_SETTINGS, FEEDBACK_MS, FIGHTERS, FIGHTER_IDS, FIGHT_MINUTE_MS, FIGHT_TITLE, IMPACT_MS, KEYS, LOCK_MS, SLOW, type FightSettings, type FighterId, type PoweredAttack } from './fightConfig';
import { applyHit, matchWinner, nextBackground, nextGauge, nextStreak, planMove, wrongAnswerPenalty, type Move, type Side } from './fightRules';
import { createFightQuestionGenerator, formatNumber, type FightQuestion } from './mathQuestions';
import { SKILLS } from './skills';
import { SkillPreview } from './SkillPreview';
import { clock, FightHudSide, FighterPortrait, SIDE_NAME, vars } from './FightDisplay';
import { OnlineFight } from './OnlineFight';
import { FightSettingsControls, FightSetupOptions, type FightSettingsDraft } from './FightSettingsControls';
import { FIGHT_OPS } from './fightOnlineProtocol';

type Combatant = {
  id: FighterId;
  hp: number;
  shield: number;
  gauge: number;
  streak: number;
  wrongAnswers: number;
  question: FightQuestion;
  lockUntil: number;
  /** ตอบผิดแล้ว: โจทย์เดิมค้างไว้จนล็อกหมด แล้วค่อยเปลี่ยนเป็นข้อใหม่ */
  refresh: boolean;
  feedback: string;
  tone?: 'correct' | 'wrong';
  feedbackUntil: number;
};
type Match = { id: number; background: number; fighters: [Combatant, Combatant]; nextQuestion: () => FightQuestion; maxHp: number; deadline: number; winner: Side | 'draw' | null };
type PendingRound = { ids: [FighterId, FighterId]; background: number; settings: FightSettings; ops: readonly MathOp[] };

const newCombatant = (id: FighterId, question: FightQuestion, maxHp: number): Combatant => ({
  id, hp: maxHp, shield: 0, gauge: 0, streak: 0, wrongAnswers: 0, question, lockUntil: 0, refresh: false, feedback: '', feedbackUntil: 0,
});
const patchFighter = (m: Match, side: Side, patch: Partial<Combatant>): Match => {
  const fighters: [Combatant, Combatant] = [m.fighters[0], m.fighters[1]];
  fighters[side] = { ...fighters[side], ...patch };
  return { ...m, fighters };
};
function attackText({ damage, heal, shield }: PoweredAttack) {
  if (heal) return `ตี ${damage} + ฟื้น ${heal}`;
  if (shield) return `ตี ${damage} + โล่ ${shield}`;
  return `ตี ${damage}`;
}

const LocalFight: FC<{ onExit: () => void }> = ({ onExit }) => {
  const [picks, setPicks] = useState<[FighterId | null, FighterId | null]>([null, null]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isAdmin = useIsAdmin();
  const canPreview = import.meta.env.DEV || isAdmin;
  const [notice, setNotice] = useState('');
  const [ops, setOps] = useState<readonly MathOp[]>(FIGHT_OPS);
  const [settings, setSettings] = useState<FightSettingsDraft>(DEFAULT_FIGHT_SETTINGS);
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
    if (maxHp === null || minutes === null) return;
    soundManager.unlock();
    const background = nextBackground(lastBackground.current);
    commit(null);
    setPendingRound({ ids, background, settings: { maxHp, minutes }, ops });
  }

  useEffect(() => {
    if (!pendingRound || !assets.ready) return;
    const { ids, background, settings: { maxHp, minutes }, ops } = pendingRound;
    const nextQuestion = createFightQuestionGenerator(ops);
    const fighters: Match['fighters'] = [newCombatant(ids[0], nextQuestion(), maxHp), newCombatant(ids[1], nextQuestion(), maxHp)];
    const t = Date.now();
    lastBackground.current = background;
    setNow(t);
    setShaking(false);
    setHealUntil([0, 0]);
    setPendingRound(null);
    commit({ id: ++matchSeq.current, background, fighters, nextQuestion, maxHp, deadline: t + minutes * FIGHT_MINUTE_MS, winner: null });
  }, [pendingRound, assets.ready]);

  // ออกจากหน้า: timer ท่าที่ค้างอยู่ต้องไม่ทำงานต่อ
  useEffect(() => () => { matchRef.current = null; }, []);

  function answer(side: Side, value: number) {
    const m = matchRef.current;
    const t = Date.now();
    if (!m || m.winner !== null || t >= m.deadline) return;
    const c = m.fighters[side];
    if (t < c.lockUntil) return;

    if (value !== c.question.answer) {
      soundManager.playWrong();
      const penalty = wrongAnswerPenalty(c.hp, c.wrongAnswers);
      const loss = penalty.hp < c.hp ? ' (-1 HP)' : '';
      const [a, b] = m.fighters;
      const hp = [side === 0 ? penalty.hp : a.hp, side === 1 ? penalty.hp : b.hp] as const;
      commit(patchFighter({ ...m, winner: matchWinner(hp, false) }, side, { ...penalty, streak: 0, refresh: true, lockUntil: t + LOCK_MS, feedback: `ลองอีกครั้ง${loss}`, tone: 'wrong', feedbackUntil: t + LOCK_MS }));
      setNow(t);
      return;
    }

    const streak = nextStreak(c.streak, true);
    const move = planMove(c.id, c.gauge, streak);
    soundManager.playCorrect(streak);
    soundManager.playAttack(move.sfx, move.kind === 'ultimate' ? 3 : 2);
    arenaRef.current?.play(side, c.id, move);
    commit(patchFighter(m, side, {
      streak,
      gauge: nextGauge(c.gauge, move.kind),
      question: m.nextQuestion(),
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
    next = { ...next, winner: matchWinner([next.fighters[0].hp, next.fighters[1].hp], false) };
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
    for (const side of [0, 1] as const) {
      if (m.fighters[side].refresh && t >= m.fighters[side].lockUntil) {
        next = patchFighter(next, side, { question: m.nextQuestion(), refresh: false, feedback: '', tone: undefined, feedbackUntil: 0 });
      }
    }
    // รอท่าที่ปล่อยช่วงท้ายกระทบก่อนตัดสิน
    if (t >= m.deadline + IMPACT_MS * SLOW.ultimate) next = { ...next, winner: matchWinner([m.fighters[0].hp, m.fighters[1].hp], true) };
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
        const choice = matchRef.current?.fighters[side].question.choices[index];
        if (index >= 0 && choice !== undefined) answer(side as Side, choice);
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
      <main className="fight-game fight-picker" ref={shellRef}>
        {topBar}
        <h1 className="fight-title">{FIGHT_TITLE}</h1>
        <section className="fight-setup" aria-label="เลือกตัวละคร">
          <div className="fight-slots">
            {([0, 1] as const).map((side) => {
              const id = picks[side];
              return (
                <button
                  type="button"
                  key={side}
                  className="fight-slot"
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
                </button>
              );
            })}
          </div>

          <FightSetupOptions ops={ops} onToggleOp={(op) => setOps((prev) => {
            const selected = prev.includes(op);
            if (selected && prev.length === 1) return prev;
            return FIGHT_OPS.filter((candidate) => candidate === op ? !selected : prev.includes(candidate));
          })}>
            <FightSettingsControls values={settings} onChange={(key, value) => setSettings((prev) => ({ ...prev, [key]: value }))} />
          </FightSetupOptions>
          <div className="fight-select-grid" role="region" aria-label="รายชื่อตัวละคร" tabIndex={0}>
            {FIGHTER_IDS.map((id) => {
              const f = FIGHTERS[id];
              return (
                <button
                  type="button"
                  key={id}
                  className="fight-card"
                  style={vars(f.color)}
                  aria-pressed={picks.includes(id)}
                  onClick={() => pickCard(id)}
                >
                  <FighterPortrait id={id} />
                  <strong>{f.name}</strong>
                  <span>โจมตี: {f.basic.name} (ตี {BASIC_DAMAGE})</span>
                  <span>สกิล: {SKILLS[id].skill.name} ({attackText(SKILLS[id].skill)})</span>
                  <span>ไม้ตาย: {f.special.name} ({attackText(f.special)})</span>
                </button>
              );
            })}
          </div>

          <div className="fight-actions">
            <button type="button" className="btn-ghost" disabled={current === null} onClick={randomPick}>สุ่ม</button>
            <button type="button" className="fight-start" disabled={!(p1 && p2) || settings.maxHp === null || settings.minutes === null}
              onClick={() => { if (p1 && p2) start([p1, p2]); }}>เริ่มศึก</button>
            {canPreview && <button type="button" className="btn-ghost" onClick={() => setPreviewOpen(true)}>ทดลองดูสกิล</button>}
          </div>
          <p className="fight-notice" role="status">{notice}</p>
        </section>
      </main>
    );
  }

  const [a, b] = match.fighters;
  const remaining = Math.max(0, match.deadline - now);
  const ko = match.fighters.some((c) => c.hp <= 0);

  const panel = (side: Side) => {
    const c = match.fighters[side];
    const f = FIGHTERS[c.id];
    const locked = now < c.lockUntil;
    const showing = now < c.feedbackUntil && c.tone !== undefined;
    return (
      <section className="fight-panel" style={vars(f.color)} aria-label={`แผง${SIDE_NAME[side]}`}>
        <h2>{SIDE_NAME[side]} · คอมโบ {c.streak}</h2>
        {live && (
          <>
            <h3 className="fight-question">{c.question.label}</h3>
            <div className="tug-answers">
              {c.question.choices.map((choice, i) => (
                <button
                  type="button"
                  key={choice}
                  disabled={locked}
                  onClick={() => answer(side, choice)}
                  aria-keyshortcuts={KEYS[side][i]}
                >
                  {formatNumber(choice)}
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
        <div className="fight-timer" aria-label={`เวลาเหลือ ${clock(remaining)}`}>{clock(remaining)}</div>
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
                {winner === 'draw' ? 'HP เท่ากัน' : `${SIDE_NAME[winner]} · ${ko ? 'KO' : 'หมดเวลา'}`}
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
