import { CameraAnswers } from '../../components/CameraAnswers';
import { useAnswerHighlight } from '../../components/useAnswerHighlight';
import { choiceLabel } from '../../choiceLabel';
import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { MONSTERS, getMonster } from '../../../shared/monsters';
import { DurationPicker } from '../../components/DurationPicker';
import { FullscreenButton } from '../../components/FullscreenButton';
import { soundManager } from '../../engine/soundManager';
import { useIsAdmin } from '../../data/adminContext';
import { useMusic } from '../../engine/useMusic';
import { QuestionPicture, hasPicture } from '../../shared-questions/QuestionPicture';
import { QuestionSettings } from '../../shared-questions/QuestionSettings';
import { defaultQuestionSettings, makeTugQuestion, tugChoiceLabel, type TugQuestion, type TugQuestionSettings } from '../../shared-questions/tugQuestions';
// shortcut: reuses the tug-of-war panel/setup styles instead of a duel-specific stylesheet; split them out if the two games' looks diverge
import '../tug-of-war/tug-of-war.css';
import { DuelArenaCanvas, type DuelSide } from './DuelArenaCanvas';

const GOAL = 8; // score lead at which the clash point reaches the opponent (visual only; it never ends the match)
const EVOLVE_EVERY = 7; // correct answers per form change
const formOf = (correct: number) => Math.min(3, Math.floor(correct / EVOLVE_EVERY));
const LOCK_MS = 1500; // wrong answer locks that player's buttons, so button-mashing doesn't pay
const FEEDBACK_MS = 2000; // answer message disappears after this long
const SIDES: DuelSide[] = ['left', 'right'];
const LABEL: Record<DuelSide, string> = { left: 'ผู้เล่น 1', right: 'ผู้เล่น 2' };

type PlayerState = { question: TugQuestion; correct: number; streak: number; feedback: string; tone?: 'correct' | 'wrong'; lockUntil: number; feedbackUntil: number };
type Match = {
  settings: TugQuestionSettings;
  deadline: number;
  target: number | null; // first to this many correct answers wins; null = play until time is up
  push: number;
  shots: { id: number; side: DuelSide }[];
  winner: DuelSide | 'draw' | null;
  players: Record<DuelSide, PlayerState>;
};

const lead = (left: number, right: number): DuelSide | 'draw' => (left > right ? 'left' : right > left ? 'right' : 'draw');
const clockText = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const LocalDuel: FC<{ onBack: () => void; onExit: () => void }> = ({ onBack, onExit }) => {
  const isAdmin = useIsAdmin();
  const [monsters, setMonsters] = useState<Record<DuelSide, string>>(() => {
    const a = Math.floor(Math.random() * MONSTERS.length);
    return { left: MONSTERS[a].id, right: MONSTERS[(a + 1 + Math.floor(Math.random() * (MONSTERS.length - 1))) % MONSTERS.length].id };
  });
  const [minutes, setMinutes] = useState(3);
  const [useTarget, setUseTarget] = useState(false);
  const [targetScore, setTargetScore] = useState('10');
  const [settings, setSettings] = useState<TugQuestionSettings>(defaultQuestionSettings);
  const [muted, setMuted] = useState(soundManager.isMuted());
  const [match, setMatch] = useState<Match | null>(null);
  const [presentedWinner, setPresentedWinner] = useState<Match['winner']>(null);
  const [now, setNow] = useState(0);
  const screenRef = useRef<HTMLElement | null>(null);
  const live = match !== null && match.winner === null;
  const { selected, highlight } = useAnswerHighlight<TugQuestion>(live);
  useMusic(match === null ? 'monster-select' : null);

  useEffect(() => {
    if (!live) return;
    soundManager.startMatchMusic('battle');
    const tick = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      setMatch((c) => c && !c.winner && time >= c.deadline ? { ...c, winner: lead(c.players.left.correct, c.players.right.correct) } : c);
    }, 200);
    return () => {
      window.clearInterval(tick);
      soundManager.stopMusic();
    };
  }, [live]);

  useEffect(() => {
    if (presentedWinner && presentedWinner !== 'draw') soundManager.playTugVictory();
  }, [presentedWinner]);

  const target = Math.floor(Number(targetScore));
  const targetValid = !useTarget || (target >= 1 && target <= 999);

  function start() {
    if (!targetValid) return;
    soundManager.unlock();
    const time = Date.now();
    const player = (): PlayerState => ({ question: makeTugQuestion(settings), correct: 0, streak: 0, feedback: '', lockUntil: 0, feedbackUntil: 0 });
    setNow(time);
    setPresentedWinner(null);
    setMatch({ settings, deadline: time + minutes * 60_000, target: useTarget ? target : null, push: 0, shots: [], winner: null, players: { left: player(), right: player() } });
  }

  function answer(side: DuelSide, value: number) {
    const time = Date.now();
    if (!match || match.winner || time >= match.deadline || time < match.players[side].lockUntil) return;
    const p = match.players[side];
    if (selected[side]) return;
    highlight(side, p.question, p.question.choices.indexOf(value));
    const ok = value === p.question.answer;
    const streak = ok ? p.streak + 1 : 0;
    const power = ok ? 1 : 0;
    const correct = p.correct + power;
    const nextPlayer: PlayerState = {
      question: makeTugQuestion(match.settings),
      correct, streak,
      feedback: ok ? 'ตอบถูก! +1' : 'ตอบผิด · รอสักครู่',
      tone: ok ? 'correct' : 'wrong',
      lockUntil: ok ? 0 : time + LOCK_MS,
      feedbackUntil: time + FEEDBACK_MS,
    };
    ok ? soundManager.playCorrect(streak) : soundManager.playWrong();
    setNow(time);
    // Both teams can finish their gesture on the same camera frame.
    setMatch(current => {
      if (!current || current.players[side].question !== p.question) return current;
      const players = { ...current.players, [side]: nextPlayer };
      const difference = players.left.correct - players.right.correct;
      const reached = current.target !== null && correct >= current.target;
      return {
        ...current,
        players,
        push: Math.max(-GOAL, Math.min(GOAL, difference)),
        shots: ok ? [...current.shots.slice(-7), { id: (current.shots.at(-1)?.id ?? 0) + 1, side }] : current.shots,
        winner: reached ? lead(players.left.correct, players.right.correct) : current.winner,
      };
    });
  }

  const view = {
    left: { monster: monsters.left, form: formOf(match?.players.left.correct ?? 0) },
    right: { monster: monsters.right, form: formOf(match?.players.right.correct ?? 0) },
    push: (match?.push ?? 0) / GOAL,
    shots: match?.shots ?? [],
    winner: match?.winner ?? null,
  };
  const seconds = match ? Math.max(0, Math.ceil((match.deadline - now) / 1000)) : minutes * 60;
  const winnerSide = presentedWinner === 'draw' ? null : presentedWinner;
  const nameOf = (side: DuelSide) => `${LABEL[side]} · ${getMonster(monsters[side]).name}`;

  // Dev-only test helper: jump a side to its next form.
  function evolve(side: DuelSide) {
    setMatch((c) => c && { ...c, players: { ...c.players, [side]: { ...c.players[side], correct: (formOf(c.players[side].correct) + 1) * EVOLVE_EVERY } } });
  }

  function renderPicker(side: DuelSide) {
    return (
      <section className="glass-card duel-side" aria-label={`เลือกมอนสเตอร์${LABEL[side]}`}>
        <h2>{LABEL[side]}</h2>
        <p>{getMonster(monsters[side]).name}</p>
        <div className="duel-pick">
          {MONSTERS.map((m) => (
            <button type="button" key={m.id} title={m.name} aria-label={m.name} aria-pressed={monsters[side] === m.id}
              onClick={() => setMonsters({ ...monsters, [side]: m.id })}>
              <img src={m.sprites[0]} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </section>
    );
  }

  function renderPanel(side: DuelSide) {
    const state = match?.players[side];
    const question = selected[side]?.question ?? state?.question;
    return (
      <section className={`tug-panel ${side === 'left' ? 'tug-panel-blue' : 'tug-panel-red'}`} aria-label={LABEL[side]}>
        <div className="tug-team-heading">
          <h2>{nameOf(side)}</h2>
          <strong aria-label={`ตอบถูก ${state?.correct ?? 0} ข้อ`}>{state?.correct ?? 0}</strong>
        </div>
        {live && state && question && match && (
          <>
            <h3 className="tug-question">{question.label}</h3>
            {hasPicture(question) && (
              <div className={`tug-picture-card tug-picture-card-${side === 'left' ? 'blue' : 'red'} duel-picture`} aria-hidden="true">
                <QuestionPicture question={question} />
              </div>
            )}
            <div className="tug-answers">
              {question.choices.map((choice, i) => (
                <button type="button" key={choice} data-selected={selected[side]?.index === i}
                  disabled={!!selected[side] || now < state.lockUntil} onClick={() => answer(side, choice)}>
                  {choiceLabel(i)} {tugChoiceLabel(question, choice)}
                </button>
              ))}
            </div>
          </>
        )}
        {(() => {
          const showing = !!state && now < state.feedbackUntil;
          return <p className={`tug-feedback${showing && state?.tone ? ` tug-feedback-${state.tone}` : ''}`} role="status">{showing ? state?.feedback : ''}</p>;
        })()}
        {(import.meta.env.DEV || isAdmin) && live && state && (
          <button type="button" className="btn-ghost" style={{ color: 'inherit', border: '1px dashed currentColor' }} disabled={formOf(state.correct) >= 3} onClick={() => evolve(side)}>🧪 พัฒนาร่าง (เทส)</button>
        )}
      </section>
    );
  }

  return (
    <main ref={screenRef} className={`tug-game${match ? ' tug-game-playing' : ''}`}>
      <header className="tug-header">
        <nav className="game-nav" aria-label="เมนูเกม">
          <button type="button" className="btn-ghost" onClick={onBack}>กลับ</button>
          <button type="button" className="btn-ghost" onClick={onExit}>เมนู</button>
        </nav>
        <h1>Math Monsters · 2 ผู้เล่น</h1>
        {match?.target != null && <span className="tug-timer" style={{ marginRight: 8 }}>🎯 {match.target}</span>}
        {match && <span className="tug-timer" aria-label={`เหลือ ${seconds} วินาที`}>{clockText(seconds)}</span>}
        {live && (
          <CameraAnswers
            questions={(['left', 'right'] as const).map(side =>
              selected[side] || now < match.players[side].lockUntil ? null : match.players[side].question)}
            onAnswer={(team, index) => {
              const side = team === 1 ? 'left' : 'right';
              answer(side, match.players[side].question.choices[index]);
            }}
          />
        )}
        <FullscreenButton targetRef={screenRef} className="btn-ghost tug-fullscreen" />
        <button className="btn-ghost" aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'} onClick={() => setMuted(soundManager.toggleMute())}>
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      {match ? (
        <div className="tug-board">
          {renderPanel('left')}
          <div className="tug-center">
            <div className="tug-stage">
              <DuelArenaCanvas view={view} onFinish={setPresentedWinner} />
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
            {presentedWinner && (
              <section className="tug-result" aria-label="ผลการแข่งขัน">
                <h2>{winnerSide ? `${nameOf(winnerSide)} ชนะ!` : 'เสมอกัน!'}</h2>
                <div className="tug-modes">
                  <button type="button" className="btn-green" onClick={() => setMatch(null)}>เล่นอีกครั้ง</button>
                </div>
              </section>
            )}
          </div>
          {renderPanel('right')}
        </div>
      ) : (
        <div className="tug-board">
          {renderPicker('left')}
          <div className="tug-center">
            <section className="tug-controls glass-card" aria-labelledby="duel-setup-heading">
              <h2 id="duel-setup-heading">ตั้งค่าโหมด 2 ผู้เล่น (จอเดียว)</h2>
              <div className="duel-options">
                <fieldset>
                  <legend>เวลาในการเล่น</legend>
                  <DurationPicker value={minutes} onChange={setMinutes} />
                </fieldset>
                <fieldset>
                  <legend>เงื่อนไขชนะ</legend>
                  <label>
                    <input type="checkbox" checked={useTarget} onChange={(e) => setUseTarget(e.target.checked)} /> ใครได้คะแนนถึงเป้าก่อนชนะ
                  </label>
                  {useTarget && (
                    <label style={{ display: 'block', marginTop: 6 }}>
                      คะแนนเป้าหมาย{' '}
                      <input type="number" inputMode="numeric" min={1} max={999} step={1} value={targetScore} style={{ width: 80 }}
                        aria-invalid={!targetValid} onChange={(e) => setTargetScore(e.target.value)} />
                    </label>
                  )}
                </fieldset>
                <div style={{ gridColumn: '1 / -1' }}>
                  <QuestionSettings value={settings} onChange={setSettings} />
                </div>
              </div>
              <p>
                ตอบถูกแล้วมอนสเตอร์ของคุณจะปล่อยพลังใส่ฝั่งตรงข้าม ข้อละ 1 คะแนน
                {useTarget ? ' ใครได้คะแนนถึงเป้าก่อนเป็นฝ่ายชนะ ถ้าหมดเวลาก่อน ฝ่ายที่คะแนนนำชนะ' : ' แข่งจนหมดเวลา ฝ่ายที่คะแนนนำชนะ'}
                {' '}ตอบผิดล็อกปุ่มสั้นๆ ตอบถูกสะสมครบทุก 7 ข้อมอนสเตอร์จะวิวัฒนาการ
              </p>
              <button className="btn-green" onClick={start} disabled={!targetValid}>เริ่มประลอง</button>
            </section>
            <DuelArenaCanvas view={view} />
          </div>
          {renderPicker('right')}
        </div>
      )}
    </main>
  );
};
