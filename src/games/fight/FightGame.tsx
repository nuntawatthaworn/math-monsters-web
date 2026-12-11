import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../../engine/soundManager';
import { FullscreenButton } from '../../components/FullscreenButton';
import { useIsAdmin } from '../../data/adminContext';
import { OP_META, type MathOp } from '../../../shared/config';
import '../tug-of-war/tug-of-war.css';
import './fight.css';
import { FightArena, type FightArenaHandle } from './FightArena';
import { drawFighter, FIGHTER_PNG, prepareFightArt } from './fighterArt';
import { BASIC_DAMAGE, FEEDBACK_MS, FIGHTERS, FIGHTER_IDS, FIGHT_TITLE, GAUGE_MAX, IMPACT_MS, KEYS, LOCK_MS, MATCH_MS, MAX_HP, SLOW, type FighterId, type PoweredAttack } from './fightConfig';
import { applyHit, matchWinner, nextGauge, nextStreak, planMove, type Move, type Side } from './fightRules';
import { formatNumber, generateFightQuestion, type FightQuestion } from './mathQuestions';
import { SKILLS } from './skills';
import { SkillPreview } from './SkillPreview';

const ALL_OPS: MathOp[] = ['add', 'sub', 'mul', 'div'];

type Combatant = {
  id: FighterId;
  hp: number;
  shield: number;
  gauge: number;
  streak: number;
  question: FightQuestion;
  lockUntil: number;
  /** ตอบผิดแล้ว: โจทย์เดิมค้างไว้จนล็อกหมด แล้วค่อยเปลี่ยนเป็นข้อใหม่ */
  refresh: boolean;
  feedback: string;
  tone?: 'correct' | 'wrong';
  feedbackUntil: number;
};
type Match = { id: number; background: number; fighters: [Combatant, Combatant]; deadline: number; winner: Side | 'draw' | null };
type PendingRound = { ids: [FighterId, FighterId]; background: number };

const SIDE_NAME = ['ผู้เล่น 1', 'ผู้เล่น 2'] as const;
const BACKGROUND_COUNT = 7;
const vars = (color: string) => ({ '--fight-color': color }) as CSSProperties;

const newCombatant = (id: FighterId, ops: readonly MathOp[]): Combatant => ({
  id, hp: MAX_HP, shield: 0, gauge: 0, streak: 0, question: generateFightQuestion(ops), lockUntil: 0, refresh: false, feedback: '', feedbackUntil: 0,
});
const patchFighter = (m: Match, side: Side, patch: Partial<Combatant>): Match => {
  const fighters: [Combatant, Combatant] = [m.fighters[0], m.fighters[1]];
  fighters[side] = { ...fighters[side], ...patch };
  return { ...m, fighters };
};
const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function attackText({ damage, heal, shield }: PoweredAttack) {
  if (heal) return `ตี ${damage} + ฟื้น ${heal}`;
  if (shield) return `ตี ${damage} + โล่ ${shield}`;
  return `ตี ${damage}`;
}

// การ์ดใช้ภาพเดียวกับในศึก; ถ้าภาพโหลดไม่สำเร็จจะวาด silhouette บน canvas แทน
const FighterPortrait: FC<{ id: FighterId }> = ({ id }) => {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const png = FIGHTER_PNG[id];
  const useImage = Boolean(png) && !failed;
  useEffect(() => {
    if (useImage) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#1c1038');
    bg.addColorStop(1, '#05030d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawFighter(ctx, id, 80, 186, 160, 0, false);
  }, [id, useImage]);
  if (useImage) return <img src={png} alt="" className="fight-portrait" loading="lazy" onError={() => setFailed(true)} />;
  return <canvas ref={ref} width={160} height={200} className="fight-portrait" aria-hidden="true" />;
};

export const FightGame: FC<{ onExit: () => void }> = ({ onExit }) => {
  const [picks, setPicks] = useState<[FighterId | null, FighterId | null]>([null, null]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isAdmin = useIsAdmin();
  const canPreview = import.meta.env.DEV || isAdmin;
  const [notice, setNotice] = useState('');
  const [ops, setOps] = useState<MathOp[]>(ALL_OPS);
  const [match, setMatchState] = useState<Match | null>(null);
  const [pendingRound, setPendingRound] = useState<PendingRound | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(() => soundManager.isMuted());
  const [shaking, setShaking] = useState(false);
  const [healUntil, setHealUntil] = useState<[number, number]>([0, 0]);
  const matchRef = useRef<Match | null>(null);
  const matchSeq = useRef(0);
  const lastBackground = useRef<number | null>(null);
  const opsRef = useRef(ops);
  opsRef.current = ops;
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
    soundManager.unlock();
    const previous = lastBackground.current;
    let background = 1 + Math.floor(Math.random() * (previous === null ? BACKGROUND_COUNT : BACKGROUND_COUNT - 1));
    if (previous !== null && background >= previous) background++;
    commit(null);
    setPendingRound({ ids, background });
  }

  useEffect(() => {
    if (!pendingRound) return;
    let active = true;
    const { ids, background } = pendingRound;
    void prepareFightArt(ids, background).then(() => {
      if (!active) return;
      const fighters: Match['fighters'] = [newCombatant(ids[0], opsRef.current), newCombatant(ids[1], opsRef.current)];
      const t = Date.now();
      lastBackground.current = background;
      setNow(t);
      setShaking(false);
      setHealUntil([0, 0]);
      setPendingRound(null);
      commit({ id: ++matchSeq.current, background, fighters, deadline: t + MATCH_MS, winner: null });
    });
    return () => { active = false; };
  }, [pendingRound]);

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
      commit(patchFighter(m, side, { streak: 0, refresh: true, lockUntil: t + LOCK_MS, feedback: 'ลองอีกครั้ง', tone: 'wrong', feedbackUntil: t + LOCK_MS }));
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
      question: generateFightQuestion(opsRef.current),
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
    const { self, enemy, absorbed } = applyHit(before, m.fighters[defender], move.damage, move.heal ?? 0, move.shield ?? 0);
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
        next = patchFighter(next, side, { question: generateFightQuestion(opsRef.current), refresh: false, feedback: '', tone: undefined, feedbackUntil: 0 });
      }
    }
    // รอท่าที่ปล่อยช่วงท้ายกระทบก่อนตัดสิน
    if (t >= m.deadline + IMPACT_MS * SLOW.ultimate) next = { ...next, winner: matchWinner([m.fighters[0].hp, m.fighters[1].hp], true) };
    if (next !== m) commit(next);
    setNow(t);
  }

  useEffect(() => {
    if (!live) return;
    soundManager.startMatchMusic('battle');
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
        <div className="fight-loading"><p role="status">กำลังโหลดภาพสนามและตัวละคร…</p></div>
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
            <button type="button" className="fight-start" disabled={!(p1 && p2)} onClick={() => { if (p1 && p2) start([p1, p2]); }}>เริ่มศึก</button>
            {canPreview && <button type="button" className="btn-ghost" onClick={() => setPreviewOpen(true)}>ทดลองดูสกิล</button>}
          </div>
          <p className="fight-notice" role="status">{notice}</p>
          <div className="fight-ops" role="group" aria-label="หมวดโจทย์">
            {ALL_OPS.map((op) => {
              const on = ops.includes(op);
              return (
                <button
                  type="button"
                  key={op}
                  className="fight-op"
                  style={vars(OP_META[op].color)}
                  aria-pressed={on}
                  onClick={() => {
                    // ต้องเหลืออย่างน้อยหนึ่งหมวด
                    if (on && ops.length === 1) return;
                    setOps((prev) => (on ? prev.filter((o) => o !== op) : ALL_OPS.filter((o) => o === op || prev.includes(o))));
                  }}
                >
                  <strong>{OP_META[op].symbol}</strong> {OP_META[op].label}
                </button>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  const [a, b] = match.fighters;
  const remaining = Math.max(0, match.deadline - now);
  const ko = match.fighters.some((c) => c.hp <= 0);

  const hud = (side: Side) => {
    const c = match.fighters[side];
    const f = FIGHTERS[c.id];
    return (
      <div className={`fight-hud-side${side === 1 ? ' fight-hud-right' : ''}`} style={vars(f.color)}>
        <div className="fight-name">{SIDE_NAME[side]} · {f.name}</div>
        <div className={`fight-bar${now < healUntil[side] ? ' fight-hp-blink' : ''}`} aria-label={`HP ${c.hp} จาก ${MAX_HP}`}>
          <div className="fight-bar-fill" style={{ width: `${c.hp}%` }} />
        </div>
        <div className={`fight-bar fight-gauge${c.gauge >= GAUGE_MAX ? ' fight-gauge-ready' : ''}`} aria-label={`เกจท่าพิเศษ ${c.gauge}`}>
          <div className="fight-bar-fill" style={{ width: `${c.gauge}%` }} />
        </div>
        <small>HP {c.hp}/{MAX_HP} · เกจ {c.gauge}{c.gauge >= GAUGE_MAX ? ' พร้อมท่าพิเศษ' : ''}{c.shield > 0 && <span className="fight-shield-value"> · โล่ {c.shield}</span>}</small>
      </div>
    );
  };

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
        {hud(0)}
        <div className="fight-timer" aria-label={`เวลาเหลือ ${clock(remaining)}`}>{clock(remaining)}</div>
        {hud(1)}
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
