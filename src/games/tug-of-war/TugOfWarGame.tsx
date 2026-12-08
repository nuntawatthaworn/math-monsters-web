import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { CONFIG, OP_META, type MathOp } from '../../../shared/config';
import { soundManager } from '../../engine/soundManager';
import { TugArena, type TugMotion } from './TugArena';
import { formatTugNumber, makeTugQuestion, topicOperations, TUG_TOPICS, type QuestionFormat, type TopicId, type TugQuestion, type TugQuestionSettings } from './tugQuestions';
import './tug-of-war.css';

export { TUG_FIELD } from './TugArena';

const SOLO_ROUND_MS = 30_000;
const GOAL = 3;
const DURATION_PRESETS = [3, 5, 10] as const;
const TEAM_NAMES = { blue: 'ทีมฟ้า', red: 'ทีมแดง' } as const;
type Team = keyof typeof TEAM_NAMES;
type Mode = 'solo' | 'versus';

type TeamState = {
  question: TugQuestion;
  score: number;
  wrong: number;
  feedback: string;
  tone?: 'correct' | 'wrong';
};
type Match = {
  mode: Mode;
  settings: TugQuestionSettings;
  deadline: number;
  target: number | null;
  questionDeadline: number;
  closed: boolean;
  motion: TugMotion;
  teams: Record<Team, TeamState>;
};

const idleMotion: TugMotion = { lead: 0, pulls: [] };

function clockText(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function isFinished(match: Match) {
  const { blue, red } = match.teams;
  return match.closed || (match.target !== null && Math.max(blue.score, red.score) >= match.target);
}

export const TugOfWarGame: FC<{ onExit: () => void }> = ({ onExit }) => {
  const screenRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [mode, setMode] = useState<Mode>('versus');
  const [duration, setDuration] = useState<(typeof DURATION_PRESETS)[number] | 'custom'>(5);
  const [customMinutes, setCustomMinutes] = useState('');
  const [topic, setTopic] = useState<TopicId>('practice');
  const [operations, setOperations] = useState<readonly MathOp[]>(CONFIG.QUESTION_OPS);
  const [format, setFormat] = useState<QuestionFormat>('equation');
  const [useTarget, setUseTarget] = useState(false);
  const [targetScore, setTargetScore] = useState('10');
  const [muted, setMuted] = useState(soundManager.isMuted());
  const [match, setMatch] = useState<Match | null>(null);
  const [now, setNow] = useState(0);
  const finished = match !== null && isFinished(match);
  const active = match !== null && !finished;
  const target = Math.floor(Number(targetScore));
  const targetValid = !useTarget || (target >= 1 && target <= 999);
  const availableOps = topicOperations(topic);
  const durationSeconds = Math.round(Number(duration === 'custom' ? customMinutes : duration) * 60);
  const durationValid = Number.isSafeInteger(durationSeconds) && durationSeconds > 0 && durationSeconds <= 2_147_483;

  useEffect(() => {
    function syncFullscreen() { setFullscreen(document.fullscreenElement === screenRef.current); }
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    if (document.fullscreenElement === screenRef.current) {
      await document.exitFullscreen();
    } else {
      await screenRef.current?.requestFullscreen();
    }
  }

  function start() {
    if (!durationValid || !targetValid) return;
    soundManager.unlock();
    const time = Date.now();
    const settings = { topic, operations, format };
    setNow(time);
    setMatch({
      mode, settings, closed: false, target: useTarget ? target : null, deadline: time + durationSeconds * 1000, questionDeadline: time + SOLO_ROUND_MS,
      motion: idleMotion,
      teams: {
        blue: { question: makeTugQuestion(settings), score: 0, wrong: 0, feedback: '' },
        red: { question: makeTugQuestion(settings), score: 0, wrong: 0, feedback: '' },
      },
    });
  }

  function answer(team: Team, round: Match, value?: number) {
    const time = Date.now();
    const expected = round.teams[team].question;
    const nextQuestion = makeTugQuestion(round.settings);
    setNow(time);
    setMatch((current) => {
      if (!current || isFinished(current) || current.teams[team].question !== expected) return current;
      if (time >= current.deadline) return { ...current, closed: true };

      const expired = value === undefined || (current.mode === 'solo' && time >= current.questionDeadline);
      const correct = !expired && value === expected.answer;
      const solo = current.mode === 'solo';
      const previous = current.teams[team];
      const wrong = previous.wrong + Number(!correct && !expired);
      const penalty = wrong !== previous.wrong && wrong % 2 === 0 && previous.score > 0;
      const feedback = expired ? 'หมดเวลา' : correct ? 'ตอบถูก!' : penalty ? 'ตอบผิด · หัก 1 คะแนน' : 'ตอบผิด';
      const teams = {
        ...current.teams,
        [team]: {
          question: nextQuestion, score: previous.score + Number(correct) - Number(penalty),
          wrong, feedback, tone: correct ? 'correct' : 'wrong',
        } satisfies TeamState,
      };
      if (solo) {
        teams.red = { ...teams.red, score: teams.red.score + Number(!correct), feedback: correct ? '' : 'ดึงเชือกได้!', tone: 'correct' };
      }
      const lead = Math.max(-GOAL, Math.min(GOAL, teams.blue.score - teams.red.score));
      const { motion } = current;
      const pull = {
        id: (motion.pulls.at(-1)?.id ?? 0) + 1,
        side: lead > motion.lead ? 'blue' : 'red',
        lead,
      } as const;

      return {
        ...current, teams, questionDeadline: time + SOLO_ROUND_MS,
        motion: lead === motion.lead ? motion : { lead, pulls: [...motion.pulls.slice(-15), pull] },
      };
    });
  }

  useEffect(() => {
    if (!match || finished) return;
    const tick = window.setInterval(() => setNow(Date.now()), 125);
    const timeoutAt = match.mode === 'solo' ? Math.min(match.deadline, match.questionDeadline) : match.deadline;
    const timeout = window.setTimeout(() => {
      if (timeoutAt < match.deadline) {
        answer('blue', match);
      } else {
        setNow(match.deadline);
        setMatch((current) => current?.deadline === match.deadline ? { ...current, closed: true } : current);
      }
    }, Math.max(0, timeoutAt - Date.now()));
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timeout);
    };
  }, [match, finished]);

  useEffect(() => {
    if (!active) return;
    soundManager.startMatchMusic();
    return () => soundManager.stopMusic();
  }, [active]);

  const { lead } = match?.motion ?? idleMotion;
  const blueScore = match?.teams.blue.score ?? 0;
  const redScore = match?.teams.red.score ?? 0;
  const winner: Team | null = !finished || blueScore === redScore ? null : blueScore > redScore ? 'blue' : 'red';
  useEffect(() => {
    if (winner) soundManager.playTugVictory();
  }, [winner, match?.deadline]);
  const marker = { '--tug-marker': `${50 - (lead / GOAL) * 50}%` } as CSSProperties;
  const seconds = match ? Math.max(0, Math.ceil((match.deadline - now) / 1000)) : Math.max(0, durationValid ? durationSeconds : 0);
  const clock = clockText(seconds);

  function renderTeam(team: Team) {
    const state = match?.teams[team];
    const opponent = team === 'red' && match?.mode === 'solo';

    return (
      <section className={`tug-panel tug-panel-${team}`} aria-label={TEAM_NAMES[team]}>
        <div className="tug-team-heading">
          <h2>{TEAM_NAMES[team]}</h2>
          <strong aria-label={`${state?.score ?? 0} คะแนน`}>{state?.score ?? 0}</strong>
        </div>
        {opponent ? (
          <p className="tug-panel-note">คู่แข่งอัตโนมัติ</p>
        ) : active && match && state ? (
          <>
            <h3 className="tug-question">{state.question.label}</h3>
            {state.question.graphic && (
              <span className={`tug-shape tug-shape-${state.question.graphic}`} role="img"
                aria-label={state.question.graphic === 'square' ? 'รูปสี่เหลี่ยมจัตุรัส' : state.question.graphic === 'triangle' ? 'รูปสามเหลี่ยมหน้าจั่ว' : 'รูปสี่เหลี่ยมผืนผ้า'}
              />
            )}
            {state.question.table && (
              <table className="tug-question-table">
                <thead><tr><th scope="col">{state.question.tableHeaders?.[0] ?? 'วัน'}</th><th scope="col">{state.question.tableHeaders?.[1] ?? 'จำนวนเล่ม'}</th></tr></thead>
                <tbody>{state.question.table.map(([day, count]) => (
                  <tr key={day}><th scope="row">{day}</th><td>{count}</td></tr>
                ))}</tbody>
              </table>
            )}
            {match.mode === 'solo' && <small>เวลาข้อนี้ {Math.max(0, Math.ceil((Math.min(match.questionDeadline, match.deadline) - now) / 1000))} วิ</small>}
            <div className="tug-answers">
              {state.question.choices.map((choice) => (
                <button type="button" key={choice} onClick={() => answer(team, match, choice)}>{formatTugNumber(choice)}</button>
              ))}
            </div>
          </>
        ) : null}
        <p className={`tug-feedback${state?.tone ? ` tug-feedback-${state.tone}` : ''}`} role="status">{state?.feedback}</p>
        {(state?.wrong ?? 0) % 2 === 1 && <p className="tug-penalty-progress">ผิดอีก 1 ข้อ หัก 1 คะแนน</p>}
      </section>
    );
  }

  return (
    <main className={`tug-game${match ? ' tug-game-playing' : ''}`} ref={screenRef}>
      <header className="tug-header">
        {match && <button type="button" className="btn-ghost" onClick={() => setMatch(null)}>กลับ</button>}
        <button type="button" className="btn-ghost" onClick={onExit}>เมนู</button>
        <h1>ชักเย่อคณิต</h1>
        {match && <span className="tug-timer" aria-label={`เหลือ ${seconds} วินาที`}>{clock}</span>}
        <button className="btn-ghost" aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          onClick={() => setMuted(soundManager.toggleMute())}>{muted ? '🔇' : '🔊'}</button>
        {document.fullscreenEnabled && (
          <button className="btn-ghost tug-fullscreen" onClick={() => void toggleFullscreen().catch(() => setFullscreen(false))}>
            {fullscreen ? 'ออกจากเต็มจอ' : 'เต็มจอ'}
          </button>
        )}
      </header>
      {match ? <div className="tug-board">
        {renderTeam('blue')}
        <div className="tug-center">
          <div className="tug-stage">
            <TugArena motion={match.motion} clock={clock} winner={winner} />
            {winner && (
              <div className={`tug-victory tug-victory-${winner}`} aria-hidden="true">
                <div className="tug-confetti">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
                <div className="tug-victory-banner">
                  <span className="tug-trophy">🏆</span>
                  <div className="tug-victory-copy">
                    <strong>{TEAM_NAMES[winner]}ชนะ!</strong>
                    <small>{blueScore} : {redScore}</small>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="tug-score" style={marker}>
            <span>ทีมฟ้า</span>
            <div
              className="tug-track" role="meter" aria-label="ตำแหน่งเชือก"
              aria-valuemin={-GOAL} aria-valuemax={GOAL} aria-valuenow={lead}
              aria-valuetext={lead === 0 ? 'อยู่ตรงกลาง' : `${lead > 0 ? 'ทีมฟ้า' : 'ทีมแดง'}นำ ${Math.abs(lead)} ช่อง`}
            />
            <span>ทีมแดง</span>
          </div>
          {finished && (
            <section className="tug-result" aria-label="ผลการแข่งขัน">
              <h2>{winner ? `${TEAM_NAMES[winner]}ชนะ!` : 'เสมอกัน!'}</h2>
              <div className="tug-modes">
                <button className="btn-green" onClick={start}>เล่นอีกครั้ง</button>
                <button className="btn-ghost" onClick={() => setMatch(null)}>ตั้งค่าเกม</button>
              </div>
            </section>
          )}
        </div>
        {renderTeam('red')}
      </div> : (
        <div className="tug-setup">
          <section className="tug-controls glass-card" aria-labelledby="tug-setup-heading">
            <h2 id="tug-setup-heading">ตั้งค่าก่อนเริ่มเกม</h2>
            <fieldset>
              <legend>รูปแบบการแข่งขัน</legend>
              <div className="tug-modes">
                <button className="btn-chip" aria-pressed={mode === 'versus'} onClick={() => setMode('versus')}>สองทีม · จอเดียว</button>
                <button className="btn-chip" aria-pressed={mode === 'solo'} onClick={() => setMode('solo')}>เล่นคนเดียว</button>
              </div>
            </fieldset>
            <fieldset>
              <legend>เวลาในการเล่น</legend>
              <div className="tug-modes">
                {DURATION_PRESETS.map((length) => (
                  <button className="btn-chip" key={length} aria-pressed={duration === length} onClick={() => setDuration(length)}>{length} นาที</button>
                ))}
                <button className="btn-chip" aria-pressed={duration === 'custom'} onClick={() => setDuration('custom')}>กำหนดเอง</button>
              </div>
              {duration === 'custom' && (
                <label className="tug-setting tug-custom-duration">
                  เวลา (นาที)
                  <input type="number" inputMode="decimal" step="any" value={customMinutes}
                    onChange={(event) => setCustomMinutes(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') start(); }} placeholder="เช่น 7.5" />
                </label>
              )}
            </fieldset>
            <fieldset>
              <legend>เงื่อนไขชนะ</legend>
              <label className="tug-check">
                <input type="checkbox" checked={useTarget} onChange={(event) => setUseTarget(event.target.checked)} />
                ชนะเมื่อทีมใดทีมหนึ่งทำคะแนนถึงเป้าหมาย
              </label>
              {useTarget && (
                <label className="tug-setting tug-custom-duration">
                  คะแนนที่ต้องทำให้ถึง
                  <input type="number" inputMode="numeric" min={1} max={999} step={1} value={targetScore}
                    onChange={(event) => setTargetScore(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') start(); }} />
                </label>
              )}
            </fieldset>
            <label className="tug-setting">
              หัวข้อคณิตศาสตร์ ป.3
              <select value={topic} onChange={(event) => {
                const id = event.target.value as TopicId;
                setTopic(id);
                setOperations(topicOperations(id));
              }}>
                <option value="practice">{TUG_TOPICS[0].label}</option>
                {[TUG_TOPICS.slice(1, 8), TUG_TOPICS.slice(8)].map((chapters, volume) => (
                  <optgroup key={volume} label={`เล่ม ${volume + 1}`}>
                    {chapters.map((chapter, index) => (
                      <option key={chapter.id} value={chapter.id}>{`บทที่ ${index + (volume ? 8 : 1)} ${chapter.label}`}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {availableOps.length > 0 && (
              <>
                <label className="tug-setting">
                  ประเภทโจทย์
                  <select value={format} onChange={(event) => setFormat(event.target.value as QuestionFormat)}>
                    <option value="equation">ประโยคสัญลักษณ์</option>
                    <option value="word">โจทย์ปัญหา</option>
                    <option value="both">สุ่มทั้งสองแบบ</option>
                  </select>
                </label>
                <fieldset>
                  <legend>หมวดคำนวณ</legend>
                  <div className="tug-modes">
                    {CONFIG.QUESTION_OPS.map((op) => (
                      <button
                        className="btn-chip" key={op} aria-pressed={operations.includes(op)}
                        disabled={!availableOps.includes(op) || (operations.length === 1 && operations.includes(op))}
                        onClick={() => setOperations((selected) => selected.includes(op) ? selected.filter((item) => item !== op) : [...selected, op])}
                      >{OP_META[op].symbol} {OP_META[op].label}</button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <p>ตอบผิดสะสม 2 ข้อ หัก 1 คะแนน {useTarget ? 'ทีมที่ทำคะแนนถึงเป้าหมายก่อนเป็นฝ่ายชนะ ถ้าหมดเวลาก่อน ทีมที่คะแนนนำชนะ' : 'แข่งจนหมดเวลา ทีมที่คะแนนนำเป็นฝ่ายชนะ'}</p>
            <button className="btn-green" onClick={start} disabled={!durationValid || !targetValid}>เริ่มเล่น</button>
          </section>
          <TugArena clock={clock} />
        </div>
      )}
    </main>
  );
};
