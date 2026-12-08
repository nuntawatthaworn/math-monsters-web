import { useEffect, useState, type CSSProperties, type FC } from 'react';
import { CONFIG, OP_META, formForScore, type MathOp } from '../../../shared/config';
import { MONSTERS, getMonster } from '../../../shared/monsters';
import { soundManager } from '../../engine/soundManager';
import { formatTugNumber, makeTugQuestion, type TugQuestion, type TugQuestionSettings } from '../tug-of-war/tugQuestions';
// shortcut: reuses the tug-of-war panel/setup styles instead of a duel-specific stylesheet; split them out if the two games' looks diverge
import '../tug-of-war/tug-of-war.css';
import { DuelArenaCanvas, type DuelSide } from './DuelArenaCanvas';

const GOAL = 8; // net power steps to push the clash point onto the opponent
const LOCK_MS = 1500; // wrong answer locks that player's buttons, so button-mashing doesn't pay
const DURATIONS = [1, 3, 5] as const;
const SIDES: DuelSide[] = ['left', 'right'];
const LABEL: Record<DuelSide, string> = { left: 'ผู้เล่น 1', right: 'ผู้เล่น 2' };

type PlayerState = { question: TugQuestion; correct: number; streak: number; feedback: string; tone?: 'correct' | 'wrong'; lockUntil: number };
type Match = {
  settings: TugQuestionSettings;
  deadline: number;
  push: number;
  shots: { id: number; side: DuelSide }[];
  winner: DuelSide | 'draw' | null;
  players: Record<DuelSide, PlayerState>;
};

const clockText = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const LocalDuel: FC<{ onExit: () => void }> = ({ onExit }) => {
  const [monsters, setMonsters] = useState<Record<DuelSide, string>>(() => {
    const a = Math.floor(Math.random() * MONSTERS.length);
    return { left: MONSTERS[a].id, right: MONSTERS[(a + 1 + Math.floor(Math.random() * (MONSTERS.length - 1))) % MONSTERS.length].id };
  });
  const [minutes, setMinutes] = useState<(typeof DURATIONS)[number]>(3);
  const [operations, setOperations] = useState<readonly MathOp[]>(CONFIG.QUESTION_OPS);
  const [muted, setMuted] = useState(soundManager.isMuted());
  const [match, setMatch] = useState<Match | null>(null);
  const [now, setNow] = useState(0);
  const live = match !== null && match.winner === null;

  useEffect(() => {
    if (!live) return;
    soundManager.startMatchMusic();
    const tick = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      setMatch((c) => c && !c.winner && time >= c.deadline ? { ...c, winner: c.push > 0 ? 'left' : c.push < 0 ? 'right' : 'draw' } : c);
    }, 200);
    return () => {
      window.clearInterval(tick);
      soundManager.stopMusic();
    };
  }, [live]);

  useEffect(() => {
    if (match?.winner && match.winner !== 'draw') soundManager.playTugVictory();
  }, [match?.winner]);

  function start() {
    soundManager.unlock();
    const time = Date.now();
    const settings: TugQuestionSettings = { topic: 'practice', operations, format: 'equation' };
    const player = (): PlayerState => ({ question: makeTugQuestion(settings), correct: 0, streak: 0, feedback: '', lockUntil: 0 });
    setNow(time);
    setMatch({ settings, deadline: time + minutes * 60_000, push: 0, shots: [], winner: null, players: { left: player(), right: player() } });
  }

  function answer(side: DuelSide, value: number) {
    const time = Date.now();
    if (!match || match.winner || time >= match.deadline || time < match.players[side].lockUntil) return;
    const p = match.players[side];
    const ok = value === p.question.answer;
    const streak = ok ? p.streak + 1 : 0;
    const power = ok ? 1 + Math.min(2, Math.floor(streak / 3)) : 0; // 3 correct in a row = 2x, 6 = 3x
    const push = Math.max(-GOAL, Math.min(GOAL, match.push + (side === 'left' ? power : -power)));
    ok ? soundManager.playCorrect(streak) : soundManager.playWrong();
    setNow(time);
    setMatch({
      ...match,
      push,
      shots: ok ? [...match.shots.slice(-7), { id: (match.shots.at(-1)?.id ?? 0) + 1, side }] : match.shots,
      winner: Math.abs(push) >= GOAL ? (push > 0 ? 'left' : 'right') : null,
      players: {
        ...match.players,
        [side]: {
          question: makeTugQuestion(match.settings),
          correct: p.correct + Number(ok), streak,
          feedback: ok ? `ตอบถูก! พลัง ×${power}` : 'ตอบผิด · รอสักครู่',
          tone: ok ? 'correct' : 'wrong',
          lockUntil: ok ? 0 : time + LOCK_MS,
        },
      },
    });
  }

  const view = {
    left: { monster: monsters.left, form: formForScore(match?.players.left.correct ?? 0) },
    right: { monster: monsters.right, form: formForScore(match?.players.right.correct ?? 0) },
    push: (match?.push ?? 0) / GOAL,
    shots: match?.shots ?? [],
    winner: match?.winner ?? null,
  };
  const seconds = match ? Math.max(0, Math.ceil((match.deadline - now) / 1000)) : minutes * 60;
  const winnerSide = match?.winner && match.winner !== 'draw' ? match.winner : null;
  const nameOf = (side: DuelSide) => `${LABEL[side]} · ${getMonster(monsters[side]).name}`;

  function renderPanel(side: DuelSide) {
    const state = match?.players[side];
    return (
      <section className={`tug-panel ${side === 'left' ? 'tug-panel-blue' : 'tug-panel-red'}`} aria-label={LABEL[side]}>
        <div className="tug-team-heading">
          <h2>{nameOf(side)}</h2>
          <strong aria-label={`ตอบถูก ${state?.correct ?? 0} ข้อ`}>{state?.correct ?? 0}</strong>
        </div>
        {live && state && match && (
          <>
            <h3 className="tug-question">{state.question.label}</h3>
            <div className="tug-answers">
              {state.question.choices.map((choice) => (
                <button type="button" key={choice} disabled={now < state.lockUntil} onClick={() => answer(side, choice)}>
                  {formatTugNumber(choice)}
                </button>
              ))}
            </div>
          </>
        )}
        <p className={`tug-feedback${state?.tone ? ` tug-feedback-${state.tone}` : ''}`} role="status">{state?.feedback}</p>
        {state && state.streak >= 3 && live && <p className="tug-penalty-progress">🔥 ตอบถูกติดกัน {state.streak} ข้อ</p>}
      </section>
    );
  }

  return (
    <main className={`tug-game${match ? ' tug-game-playing' : ''}`}>
      <header className="tug-header">
        <button className="btn-ghost" onClick={onExit}>← กลับ</button>
        <h1>Math Monsters · 2 ผู้เล่น</h1>
        {match && <span className="tug-timer" aria-label={`เหลือ ${seconds} วินาที`}>{clockText(seconds)}</span>}
        <button className="btn-ghost" aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'} onClick={() => setMuted(soundManager.toggleMute())}>
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      {match ? (
        <div className="tug-board">
          {renderPanel('left')}
          <div className="tug-center">
            <div className="tug-stage">
              <DuelArenaCanvas view={view} />
              {winnerSide && (
                <div className={`tug-victory tug-victory-${winnerSide === 'left' ? 'blue' : 'red'}`} aria-hidden="true">
                  <div className="tug-confetti">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
                  <div className="tug-victory-banner">
                    <span className="tug-trophy">🏆</span>
                    <div className="tug-victory-copy">
                      <strong>{nameOf(winnerSide)} ชนะ!</strong>
                      <small>{match.players.left.correct} : {match.players.right.correct}</small>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="tug-score" style={{ '--tug-marker': `${50 + (view.push * 50)}%` } as CSSProperties}>
              <span>{LABEL.left}</span>
              <div className="tug-track" role="meter" aria-label="จุดปะทะพลัง" aria-valuemin={-GOAL} aria-valuemax={GOAL} aria-valuenow={match.push} />
              <span>{LABEL.right}</span>
            </div>
            {match.winner && (
              <section className="tug-result" aria-label="ผลการแข่งขัน">
                <h2>{winnerSide ? `${nameOf(winnerSide)} ชนะ!` : 'เสมอกัน!'}</h2>
                <div className="tug-modes">
                  <button className="btn-green" onClick={start}>เล่นอีกครั้ง</button>
                  <button className="btn-ghost" onClick={() => setMatch(null)}>ตั้งค่าเกม</button>
                </div>
              </section>
            )}
          </div>
          {renderPanel('right')}
        </div>
      ) : (
        <div className="tug-setup">
          <section className="tug-controls glass-card" aria-labelledby="duel-setup-heading">
            <h2 id="duel-setup-heading">ตั้งค่าโหมด 2 ผู้เล่น (จอเดียว)</h2>
            {SIDES.map((side) => (
              <label className="tug-setting" key={side}>
                มอนสเตอร์{LABEL[side]}
                <select value={monsters[side]} onChange={(e) => setMonsters({ ...monsters, [side]: e.target.value })}>
                  {MONSTERS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
            ))}
            <fieldset>
              <legend>เวลาในการเล่น</legend>
              <div className="tug-modes">
                {DURATIONS.map((m) => (
                  <button className="btn-chip" key={m} aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m} นาที</button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>หมวดคำนวณ</legend>
              <div className="tug-modes">
                {CONFIG.QUESTION_OPS.map((op) => (
                  <button
                    className="btn-chip" key={op} aria-pressed={operations.includes(op)}
                    disabled={operations.length === 1 && operations.includes(op)}
                    onClick={() => setOperations((sel) => sel.includes(op) ? sel.filter((o) => o !== op) : [...sel, op])}
                  >{OP_META[op].symbol} {OP_META[op].label}</button>
                ))}
              </div>
            </fieldset>
            <p>
              ตอบถูกแล้วมอนสเตอร์ของคุณจะปล่อยพลังดันจุดปะทะเข้าหาฝั่งตรงข้าม ตอบถูกติดกัน 3 ข้อพลังเป็น ×2 และ 6 ข้อเป็น ×3
              ดันจุดปะทะไปถึงมอนสเตอร์ฝ่ายตรงข้ามก่อนเป็นฝ่ายชนะ ถ้าหมดเวลาฝ่ายที่ดันได้มากกว่าชนะ ตอบผิดล็อกปุ่มสั้นๆ
              ตอบถูกสะสมครบ 10/20/30 ข้อมอนสเตอร์จะวิวัฒนาการ
            </p>
            <button className="btn-green" onClick={start}>เริ่มประลอง</button>
          </section>
          <DuelArenaCanvas view={view} />
        </div>
      )}
    </main>
  );
};
