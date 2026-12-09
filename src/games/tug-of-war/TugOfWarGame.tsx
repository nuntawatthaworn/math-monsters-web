import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { CONFIG, OP_META, type MathOp } from '../../../shared/config';
import { soundManager } from '../../engine/soundManager';
import { TugArena, type TugMotion, type TugTeam as Team } from './TugArena';
import { QuestionPicture, hasPicture } from './QuestionPicture';
import { formatTugNumber, makeTugQuestion, tugChoiceLabel, topicOperations, topicSubtopics, TUG_TOPICS, type QuestionFormat, type TopicId, type TugQuestion, type TugQuestionSettings } from './tugQuestions';
import './tug-of-war.css';

export { TUG_FIELD } from './TugArena';

const SOLO_ROUND_MS = 30_000;
const FEEDBACK_MS = 2_000;
const TEACHER_REVEAL_MS = 4_000;
const TEACHER_USES_PER_MATCH = 2;
const TEACHER_SIGN_IMAGE = '/assets/teacher-beam/answer-sign.png';
const DISHWASH_SECONDS = 8;
const DISHWASH_MS = DISHWASH_SECONDS * 1_000;
const DISHWASH_DESCRIPTION = `ล็อกปุ่มคู่แข่ง ${DISHWASH_SECONDS} วินาที`;
const MOTHER_CALL_MS = 1_400;
const MOTHER_IMAGE = '/assets/arena/school-tug-of-war-mother-calls.webp';
const DISHWASH_IMAGE = '/assets/arena/school-tug-of-war-dishwashing.webp';
const DISHWASH_ICON = '/assets/arena/school-tug-of-war-dishwashing-icon.webp';
const GOAL = 3;
const DURATION_PRESETS = [3, 5, 10] as const;
const TEAM_NAMES = { blue: 'ทีมฟ้า', red: 'ทีมแดง' } as const;
type Mode = 'solo' | 'versus';
type Skill = 'teacher' | 'banana' | 'dishwashing';
type SkillConfirmation = { skill: Skill; question: TugQuestion; dishwashingUntil?: number };

type TeamFeedback = { text: string; tone: 'correct' | 'wrong'; expiresAt: number };
type TeamState = {
  question: TugQuestion;
  score: number;
  wrong: number;
  feedback?: TeamFeedback;
  teacherUsesLeft: number;
  bananaUsed: boolean;
  dishwashingUsed: boolean;
  dishwashingUntil?: number;
};
const DEFAULT_TOPIC: TopicId = 'length'; // หัวข้อที่เลือกไว้ตอนเปิดหน้าตั้งค่า
type TeacherReveal ={ team: Team; answer: string; text: boolean; expiresAt: number };
type Match = {
  mode: Mode;
  settings: TugQuestionSettings;
  deadline: number;
  target: number | null;
  questionDeadline: number;
  closed: boolean;
  motion: TugMotion;
  teams: Record<Team, TeamState>;
  teacherReveal?: TeacherReveal;
};

const idleMotion: TugMotion = { lead: 0, pulls: [] };
const OPPONENT: Record<Team, Team> = { blue: 'red', red: 'blue' };

function moveRope(motion: TugMotion, teams: Match['teams']): TugMotion {
  const lead = Math.max(-GOAL, Math.min(GOAL, teams.blue.score - teams.red.score));
  if (lead === motion.lead) return motion;
  const pull = {
    id: (motion.pulls.at(-1)?.id ?? 0) + 1,
    side: lead > motion.lead ? 'blue' : 'red',
    lead,
  } as const;
  return { ...motion, lead, pulls: [...motion.pulls.slice(-15), pull] };
}

function clockText(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function isFinished(match: Match) {
  const { blue, red } = match.teams;
  return match.closed || (match.target !== null && Math.max(blue.score, red.score) >= match.target);
}

function isWashingDishes(team: TeamState, time: number) {
  return (team.dishwashingUntil ?? 0) > time;
}

function canUseSkill(match: Match, team: Team, time: number) {
  return !isFinished(match) && time < match.deadline &&
    !isWashingDishes(match.teams[team], time) &&
    (match.mode !== 'solo' || (team === 'blue' && time < match.questionDeadline));
}

export const TugOfWarGame: FC<{ onExit: () => void }> = ({ onExit }) => {
  const screenRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [mode, setMode] = useState<Mode>('versus');
  const [duration, setDuration] = useState<(typeof DURATION_PRESETS)[number] | 'custom'>(5);
  const [customMinutes, setCustomMinutes] = useState('');
  const [topic, setTopic] = useState<TopicId>(DEFAULT_TOPIC);
  const [operations, setOperations] = useState<readonly MathOp[]>(topicOperations(DEFAULT_TOPIC));
  const [format, setFormat] = useState<QuestionFormat>('equation');
  const [subtopics, setSubtopics] = useState<readonly string[]>(() => topicSubtopics(DEFAULT_TOPIC).map((subtopic) => subtopic.id));
  const [useTarget, setUseTarget] = useState(false);
  const [targetScore, setTargetScore] = useState('10');
  const [muted, setMuted] = useState(soundManager.isMuted());
  const [match, setMatch] = useState<Match | null>(null);
  const [pendingSkills, setPendingSkills] = useState<Partial<Record<Team, SkillConfirmation>>>({});
  const [now, setNow] = useState(0);
  const finished = match !== null && isFinished(match);
  const active = match !== null && !finished;
  const teacherReveal = active ? match.teacherReveal : undefined;
  const dishwashingTarget = active
    ? (['blue', 'red'] as const).find((team) => isWashingDishes(match.teams[team], now))
    : undefined;
  const dishwashingUntil = dishwashingTarget ? match?.teams[dishwashingTarget].dishwashingUntil : undefined;
  const dishwashingSeconds = dishwashingUntil ? Math.ceil((dishwashingUntil - now) / 1000) : 0;
  const motherCalling = Boolean(dishwashingUntil && now < dishwashingUntil - DISHWASH_MS + MOTHER_CALL_MS);
  const blueFeedback = match?.teams.blue.feedback;
  const redFeedback = match?.teams.red.feedback;
  const target = Math.floor(Number(targetScore));
  const targetValid = !useTarget || (target >= 1 && target <= 999);
  const availableOps = topicOperations(topic);
  const availableSubtopics = topicSubtopics(topic);
  const durationSeconds = Math.round(Number(duration === 'custom' ? customMinutes : duration) * 60);
  const durationValid = Number.isSafeInteger(durationSeconds) && durationSeconds > 0 && durationSeconds <= 2_147_483;

  useEffect(() => {
    for (const src of [TEACHER_SIGN_IMAGE, MOTHER_IMAGE, DISHWASH_IMAGE]) {
      new Image().src = src;
    }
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
    const settings = { topic, operations, format, subtopics };
    setPendingSkills({});
    setNow(time);
    setMatch({
      mode, settings, closed: false, target: useTarget ? target : null, deadline: time + durationSeconds * 1000, questionDeadline: time + SOLO_ROUND_MS,
      motion: idleMotion,
      teams: {
        blue: { question: makeTugQuestion(settings), score: 0, wrong: 0, teacherUsesLeft: TEACHER_USES_PER_MATCH, bananaUsed: false, dishwashingUsed: false },
        red: { question: makeTugQuestion(settings), score: 0, wrong: 0, teacherUsesLeft: TEACHER_USES_PER_MATCH, bananaUsed: false, dishwashingUsed: false },
      },
    });
  }

  function throwBanana(team: Team) {
    const time = Date.now();
    setNow(time);
    setMatch((current) => {
      if (!current || !canUseSkill(current, team, time)) return current;
      const opponent = OPPONENT[team];
      const thrower = current.teams[team];
      const hit = current.teams[opponent];
      if (thrower.bananaUsed || hit.score === 0) return current;

      const teams: Match['teams'] = {
        ...current.teams,
        [team]: { ...thrower, bananaUsed: true },
        [opponent]: {
          ...hit, score: hit.score - 1,
          feedback: { text: 'ลื่นเปลือกกล้วย · เสีย 1 คะแนน', tone: 'wrong', expiresAt: time + FEEDBACK_MS },
        },
      };
      return {
        ...current,
        teams,
        motion: {
          ...moveRope(current.motion, teams),
          bananaHits: { ...current.motion.bananaHits, [opponent]: time },
        },
      };
    });
  }

  function sendToWashDishes(team: Team) {
    const time = Date.now();
    setNow(time);
    setMatch((current) => {
      if (!current || !canUseSkill(current, team, time)) return current;
      const thrower = current.teams[team];
      if (thrower.dishwashingUsed) return current;
      const opponent = OPPONENT[team];
      return {
        ...current,
        teams: {
          ...current.teams,
          [team]: { ...thrower, dishwashingUsed: true },
          [opponent]: { ...current.teams[opponent], dishwashingUntil: time + DISHWASH_MS },
        },
      };
    });
  }

  function revealAnswer(team: Team, expected: TugQuestion) {
    const time = Date.now();
    setNow(time);
    setMatch((current) => {
      if (!current || !canUseSkill(current, team, time)) return current;
      const state = current.teams[team];
      if (state.teacherUsesLeft === 0 || state.question !== expected || (current.teacherReveal?.expiresAt ?? 0) > time) return current;
      return {
        ...current,
        teams: { ...current.teams, [team]: { ...state, teacherUsesLeft: state.teacherUsesLeft - 1 } },
        teacherReveal: { team, answer: tugChoiceLabel(expected, expected.answer), text: Boolean(expected.choiceLabels), expiresAt: time + TEACHER_REVEAL_MS },
      };
    });
  }

  useEffect(() => {
    if (!teacherReveal) return;
    const timeout = window.setTimeout(() => {
      setMatch((current) => current?.teacherReveal === teacherReveal ? { ...current, teacherReveal: undefined } : current);
    }, Math.max(0, teacherReveal.expiresAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [teacherReveal]);

  useEffect(() => {
    if (!dishwashingUntil) return;
    const timeout = window.setTimeout(() => setNow(Date.now()), Math.max(0, dishwashingUntil - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [dishwashingUntil]);

  useEffect(() => {
    const feedbackByTeam = { blue: blueFeedback, red: redFeedback };
    const timeouts = (['blue', 'red'] as const).flatMap((team) => {
      const feedback = feedbackByTeam[team];
      if (!feedback) return [];
      return window.setTimeout(() => {
        setMatch((current) => {
          if (!current || current.teams[team].feedback !== feedback) return current;
          const teams = { ...current.teams, [team]: { ...current.teams[team], feedback: undefined } };
          return { ...current, teams };
        });
      }, Math.max(0, feedback.expiresAt - Date.now()));
    });
    return () => timeouts.forEach((timeout) => window.clearTimeout(timeout));
  }, [blueFeedback, redFeedback]);

  function answer(team: Team, round: Match, value?: number) {
    const time = Date.now();
    const expected = round.teams[team].question;
    const nextQuestion = makeTugQuestion(round.settings);
    setNow(time);
    setMatch((current) => {
      if (!current || isFinished(current) || current.teams[team].question !== expected) return current;
      if (time >= current.deadline) return { ...current, closed: true };
      if (value !== undefined && isWashingDishes(current.teams[team], time)) return current;

      const expired = value === undefined || (current.mode === 'solo' && time >= current.questionDeadline);
      const correct = !expired && value === expected.answer;
      const solo = current.mode === 'solo';
      const previous = current.teams[team];
      const wrong = previous.wrong + Number(!correct && !expired);
      const penalty = wrong !== previous.wrong && wrong % 2 === 0 && previous.score > 0;
      const text = expired ? 'หมดเวลา' : correct ? 'ตอบถูก!' : penalty ? 'ตอบผิด · หัก 1 คะแนน' : 'ตอบผิด';
      const expiresAt = time + FEEDBACK_MS;
      const teams: Match['teams'] = {
        ...current.teams,
        [team]: {
          ...previous,
          question: nextQuestion, score: previous.score + Number(correct) - Number(penalty),
          wrong, feedback: { text, tone: correct ? 'correct' : 'wrong', expiresAt },
        },
      };
      if (solo) {
        const botPulls = !correct && !isWashingDishes(teams.red, time);
        teams.red = {
          ...teams.red, score: teams.red.score + Number(botPulls),
          feedback: botPulls ? { text: 'ดึงเชือกได้!', tone: 'correct', expiresAt } : undefined,
        };
      }
      return {
        ...current, teams, questionDeadline: time + SOLO_ROUND_MS,
        motion: moveRope(current.motion, teams),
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

  // โจทย์ที่แสดงให้ทีมนั้นเห็น (ตรงกับเงื่อนไขใน renderTeam) ใช้วาดภาพประกอบโจทย์ทับครึ่งสนามของทีม
  function visibleQuestion(team: Team) {
    if (!active || !match || (team === 'red' && match.mode === 'solo')) return undefined;
    return match.teams[team]?.question;
  }

  function renderTeam(team: Team) {
    const state = match?.teams[team];
    const opponent = team === 'red' && match?.mode === 'solo';
    const locked = dishwashingTarget === team;
    const opponentHasPoints = (match?.teams[OPPONENT[team]].score ?? 0) > 0;
    const pending = pendingSkills[team];
    const skillDisabled: Record<Skill, boolean> = {
      teacher: locked || !state?.teacherUsesLeft || Boolean(teacherReveal),
      banana: locked || state?.bananaUsed === true || !opponentHasPoints,
      dishwashing: locked || state?.dishwashingUsed === true,
    };
    const confirming = pending && pending.question === state?.question &&
      pending.dishwashingUntil === state.dishwashingUntil && !skillDisabled[pending.skill] ? pending : undefined;
    const confirmationId = `tug-skill-confirm-${team}`;
    const confirmationText: Record<Skill, string> = {
      teacher: `ใช้ครูบีมเฉลยข้อนี้ไหม? เหลือ ${state?.teacherUsesLeft} ครั้งในรอบนี้`,
      banana: 'ใช้สกิลโยนเปลือกกล้วยไหม? คู่แข่งจะเสีย 1 คะแนน',
      dishwashing: `ใช้สกิลแม่ใช้ล้างจานไหม? ${DISHWASH_DESCRIPTION}`,
    };

    function confirmationProps(skill: Skill) {
      const expanded = confirming?.skill === skill;
      return {
        disabled: skillDisabled[skill],
        'aria-expanded': expanded,
        'aria-controls': expanded ? confirmationId : undefined,
        onClick: () => {
          if (!state) return;
          setPendingSkills((current) => ({
            ...current,
            [team]: expanded ? undefined : { skill, question: state.question, dishwashingUntil: state.dishwashingUntil },
          }));
        },
      };
    }

    function cancelConfirmation() {
      setPendingSkills((current) => ({ ...current, [team]: undefined }));
    }

    function confirmSkill() {
      if (!confirming) return;
      cancelConfirmation();
      switch (confirming.skill) {
        case 'teacher': revealAnswer(team, confirming.question); break;
        case 'banana': throwBanana(team); break;
        case 'dishwashing': sendToWashDishes(team); break;
      }
    }

    return (
      <section className={`tug-team tug-team-${team}`} aria-label={TEAM_NAMES[team]}>
        <div className={`tug-panel tug-panel-${team}`}>
          <div className="tug-team-heading">
            <h2>{TEAM_NAMES[team]}</h2>
            <strong aria-label={`${state?.score ?? 0} คะแนน`}>{state?.score ?? 0}</strong>
          </div>
          {opponent ? (
            <p className="tug-panel-note">คู่แข่งอัตโนมัติ</p>
          ) : active && match && state ? (
            <>
              <h3 className="tug-question">{state.question.label}</h3>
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
                  <button type="button" key={choice} disabled={locked} onClick={() => answer(team, match, choice)}>{tugChoiceLabel(state.question, choice)}</button>
                ))}
              </div>
            </>
          ) : null}
          {locked && <p className="tug-dish-lock">กำลังล้างจาน · อีก {dishwashingSeconds} วิ</p>}
          <p className={`tug-feedback${state?.feedback ? ` tug-feedback-${state.feedback.tone}` : ''}`} role="status">{state?.feedback?.text}</p>
          {(state?.wrong ?? 0) % 2 === 1 && <p className="tug-penalty-progress">ผิดอีก 1 ข้อ หัก 1 คะแนน</p>}
        </div>
        {active && state && !opponent && (
          <div className="tug-skills" role="group" aria-label={`สกิล${TEAM_NAMES[team]}`}>
            <div className="tug-skill-bar">
              <button type="button" className="tug-skill" {...confirmationProps('teacher')}
                aria-label={`ครูบีมเฉลย เหลือ ${state.teacherUsesLeft} ครั้ง`}>
                <span className="tug-skill-art" aria-hidden="true">
                  <span className="tug-skill-icon"><img src="/assets/teacher-beam/arms-crossed.webp" alt="" draggable={false} /></span>
                  <span className="tug-skill-count">x{state.teacherUsesLeft}</span>
                </span>
                <strong>ครูบีมเฉลย</strong>
              </button>
              <button type="button" className="tug-skill" {...confirmationProps('banana')}
                aria-label={state.bananaUsed ? 'โยนเปลือกกล้วย ใช้แล้ว' : 'โยนเปลือกกล้วย ลดคะแนนคู่แข่ง 1 คะแนน เหลือ 1 ครั้ง'}
                title={!opponentHasPoints && !state.bananaUsed ? 'ใช้ได้เมื่อคู่แข่งมีคะแนน' : 'ลดคะแนนคู่แข่ง 1 คะแนน'}>
                <span className="tug-skill-art" aria-hidden="true">
                  <span className="tug-skill-icon tug-banana-icon">
                    <img src="/assets/arena/school-tug-of-war-banana-peel-icon.webp" alt="" draggable={false} />
                  </span>
                  <span className="tug-skill-count">x{Number(!state.bananaUsed)}</span>
                </span>
                <strong>โยนเปลือกกล้วย</strong>
              </button>
              <button type="button" className="tug-skill" {...confirmationProps('dishwashing')}
                aria-label={state.dishwashingUsed ? 'แม่ใช้ล้างจาน ใช้แล้ว' : `แม่ใช้ล้างจาน ${DISHWASH_DESCRIPTION} เหลือ 1 ครั้ง`}
                title={DISHWASH_DESCRIPTION}>
                <span className="tug-skill-art" aria-hidden="true">
                  <span className="tug-skill-icon tug-dish-icon"><img src={DISHWASH_ICON} alt="" draggable={false} /></span>
                  <span className="tug-skill-count">x{Number(!state.dishwashingUsed)}</span>
                </span>
                <strong>แม่ใช้ล้างจาน</strong>
              </button>
            </div>
            {confirming && (
              <div className="tug-skill-confirm" id={confirmationId} role="group" aria-labelledby={`${confirmationId}-prompt`}>
                <p id={`${confirmationId}-prompt`}>{confirmationText[confirming.skill]}</p>
                <div className="tug-skill-actions">
                  <button type="button" className="btn-ghost" onClick={confirmSkill}>ยืนยันใช้</button>
                  <button type="button" className="btn-ghost" onClick={cancelConfirmation}>ยกเลิก</button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <main className={`tug-game${match ? ' tug-game-playing' : ''}`} ref={screenRef}>
      <header className="tug-header">
        <nav className="game-nav" aria-label="เมนูเกม">
          {match && <button type="button" className="btn-ghost" onClick={() => setMatch(null)}>กลับ</button>}
          <button type="button" className="btn-ghost" onClick={onExit}>เมนู</button>
        </nav>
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
            {(['blue', 'red'] as const).map((team) => {
              const question = visibleQuestion(team);
              return question && hasPicture(question) ? (
                <div key={team} className={`tug-picture-card tug-picture-card-${team}`} aria-hidden="true">
                  <QuestionPicture question={question} />
                </div>
              ) : null;
            })}
            {teacherReveal && (
              <div className={`tug-teacher-reveal tug-team-${teacherReveal.team}`} role="status">
                <div className="tug-teacher-figure">
                  <img src={TEACHER_SIGN_IMAGE} width={805} height={1953} alt="ครูบีมชูป้าย" draggable={false} />
                  <div className={`tug-teacher-sign${teacherReveal.text ? ' tug-teacher-sign-text' : ''}`}>
                    <span>{TEAM_NAMES[teacherReveal.team]}</span>
                    <strong aria-label={`คำตอบ ${teacherReveal.answer}`}>{teacherReveal.answer}</strong>
                  </div>
                  <span className="tug-teacher-countdown" aria-hidden="true">{Math.max(1, Math.ceil((teacherReveal.expiresAt - now) / 1000))}</span>
                </div>
              </div>
            )}
            {dishwashingTarget && (
              <div className={`tug-dish-scene tug-team-${dishwashingTarget}`} role="status">
                <img src={motherCalling ? MOTHER_IMAGE : DISHWASH_IMAGE}
                  alt={motherCalling ? 'คุณแม่เรียกจากครัว' : 'มือกำลังถูจานในซิงก์ล้างจาน'} draggable={false} />
                <span className="tug-dish-team">{TEAM_NAMES[dishwashingTarget]}</span>
                {motherCalling && <p className="tug-dish-dialogue">ลูกจ๋าล้างจานให้แม่หน่อย</p>}
                <span className="tug-dish-countdown" aria-hidden="true">{dishwashingSeconds}</span>
              </div>
            )}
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
                setSubtopics(topicSubtopics(id).map((subtopic) => subtopic.id));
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
            {availableSubtopics.length > 0 && (
              <fieldset>
                <legend>หัวข้อย่อย</legend>
                {availableSubtopics.map(({ id, label }) => {
                  const checked = subtopics.includes(id);
                  return (
                    <label className="tug-check" key={id}>
                      <input type="checkbox" checked={checked} disabled={checked && subtopics.length === 1}
                        onChange={() => setSubtopics((selected) => checked ? selected.filter((item) => item !== id) : [...selected, id])} />
                      {label}
                    </label>
                  );
                })}
              </fieldset>
            )}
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
            <p>โยนเปลือกกล้วยได้ทีมละ 1 ครั้งเมื่อคู่แข่งมีคะแนน ใช้แล้วคู่แข่งเสีย 1 คะแนน</p>
            <p>แม่ใช้ล้างจานได้ทีมละ 1 ครั้ง {DISHWASH_DESCRIPTION}</p>
            <button className="btn-green" onClick={start} disabled={!durationValid || !targetValid}>เริ่มเล่น</button>
          </section>
          <TugArena clock={clock} />
        </div>
      )}
    </main>
  );
};
