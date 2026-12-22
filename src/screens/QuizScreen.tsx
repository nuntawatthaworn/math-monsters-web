import React, { useEffect, useRef, useState } from 'react';
import { CameraAnswers } from '../components/CameraAnswers';
import { useAnswerHighlight } from '../components/useAnswerHighlight';
import { choiceLabel } from '../choiceLabel';
import { Clock, Flame, PlusCircle, Sparkles, Swords, Trophy } from 'lucide-react';
import {
  CONFIG,
  ELEMENT_META,
  FORM_LABELS,
  nextThresholdForScore,
  OP_META,
} from '../../shared/config';
import { getMonster } from '../../shared/monsters';
import type { AnswerResult, QuestionPublic, RoomSnapshot } from '../../shared/types';
import { MonsterStage, type MonsterStageHandle } from '../components/MonsterStage';
import { soundManager } from '../engine/soundManager';
import { EVOLUTION_DURATION } from '../engine/skillPresentation';

interface QuizScreenProps {
  room: RoomSnapshot;
  myPlayerId: string;
  question: QuestionPublic | null;
  lastResult: AnswerResult | null;
  onSubmitAnswer: (questionId: string, selectedIndex: number) => void;
  onEndQuizEarly: () => void;
  onDebugAddScore?: () => void;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
  room,
  myPlayerId,
  question: incoming,
  lastResult,
  onSubmitAnswer,
  onEndQuizEarly,
  onDebugAddScore,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [evolveBanner, setEvolveBanner] = useState(false);
  const [answeredQuestionId, setAnsweredQuestionId] = useState<string | null>(null);
  const { selected, highlight } = useAnswerHighlight<QuestionPublic>(true);
  const question = selected[0]?.question ?? incoming;

  function answer(index: number) {
    if (!question || answeredQuestionId === question.id) return;
    highlight(0, question, index);
    setAnsweredQuestionId(question.id);
    onSubmitAnswer(question.id, index);
  }
  const stageRef = useRef<MonsterStageHandle | null>(null);

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = room.hostId === myPlayerId;
  const monster = getMonster(me?.monster);
  const elMeta = ELEMENT_META[monster.element];
  const score = me?.score ?? 0;
  const form = me?.form ?? 0;
  const streak = me?.streak ?? 0;
  const currentSkill = monster.skills[form];

  // Countdown timer
  useEffect(() => {
    const tick = () => {
      if (!room.quizEndsAt) return;
      setSecondsLeft(Math.max(0, Math.ceil((room.quizEndsAt - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room.quizEndsAt]);

  // Reset local lock when a new question arrives
  useEffect(() => {
    setAnsweredQuestionId(null);
  }, [question?.id]);

  useEffect(() => {
    if (!evolveBanner) return;
    const timer = setTimeout(() => setEvolveBanner(false), EVOLUTION_DURATION * 1000);
    return () => clearTimeout(timer);
  }, [evolveBanner]);

  // Trigger monster animations & sound when answer result arrives
  useEffect(() => {
    if (!lastResult) return;
    if (lastResult.evolved) {
      stageRef.current?.triggerEvolution(lastResult.previousForm, lastResult.form);
      setEvolveBanner(true);
    } else if (lastResult.correct) {
      soundManager.playCorrect(lastResult.streak);
      stageRef.current?.triggerAction('cheer');
    } else {
      soundManager.playWrong();
      stageRef.current?.triggerAction('hit');
    }
  }, [lastResult]);

  // Keyboard shortcuts 1-4
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!question || answeredQuestionId === question.id) return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && idx < question.choices.length) {
        answer(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [question, answeredQuestionId, onSubmitAnswer]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const nextThreshold = nextThresholdForScore(score);
  const prevThreshold = form === 0 ? 0 : CONFIG.EVOLVE_THRESHOLDS[form - 1];
  const progressPct = nextThreshold
    ? Math.min(100, Math.max(0, ((score - prevThreshold) / (nextThreshold - prevThreshold)) * 100))
    : 100;

  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
  const showLeaderboard = !room.isSolo && room.players.length > 1;

  return (
    <div className="container">
      {/* Top Status Bar */}
      <div
        className="glass-card"
        style={{
          padding: '14px 20px',
          marginBottom: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '1.35rem',
              fontWeight: 800,
              color: secondsLeft <= 15 ? '#f87171' : '#fde047',
            }}
          >
            <Clock size={22} />
            {mins}:{secs.toString().padStart(2, '0')}
          </div>
          <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
            คะแนน: <span style={{ color: '#4ade80', fontSize: '1.35rem' }}>{score}</span>
          </div>
          {streak >= 2 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'rgba(249, 115, 22, 0.25)',
                border: '1px solid #fb923c',
                color: '#fed7aa',
                padding: '4px 12px',
                borderRadius: 999,
                fontWeight: 700,
              }}
            >
              <Flame size={16} color="#fb923c" />
              ต่อเนื่อง {streak}!
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {onDebugAddScore && (
            <button
              className="btn-ghost"
              style={{
                borderColor: 'rgba(74, 222, 128, 0.55)',
                background: 'rgba(34, 197, 94, 0.16)',
                color: '#86efac',
              }}
              onClick={() => {
                soundManager.playClick();
                onDebugAddScore();
              }}
              title="เฉพาะรันบน Local: บวกทีละ 10 คะแนนเพื่อทดสอบแปลงร่าง"
            >
              <PlusCircle size={16} />
              +10 คะแนน (เทสแปลงร่าง)
            </button>
          )}

          {isHost && (
            <button
              className="btn-ghost"
              style={{ borderColor: 'rgba(250,204,21,0.45)', color: '#fde047' }}
              onClick={() => {
                soundManager.playClick();
                onEndQuizEarly();
              }}
            >
              <Swords size={16} />
              จบควิซ → เข้าลานประลอง
            </button>
          )}
        </div>
      </div>

      <div className={`quiz-layout ${showLeaderboard ? '' : 'solo'}`}>
        {/* Left: Monster Companion Stage */}
        <div
          className="glass-card"
          style={{
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: elMeta.bg,
          }}
        >
          {evolveBanner && (
            <div className="evolve-banner">
              <Sparkles size={18} style={{ display: 'inline', marginRight: 6 }} />
              วิวัฒนาการเป็นร่าง {form + 1} • ปลดล็อก &ldquo;{currentSkill.name}&rdquo;!
            </div>
          )}

          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{monster.name}</div>
          <div style={{ fontSize: '0.88rem', color: '#e2e8f0', marginBottom: 4 }}>
            {FORM_LABELS[form]}
          </div>
          <div
            style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: currentSkill.secondary,
              background: 'rgba(15, 23, 42, 0.5)',
              border: `1px solid ${currentSkill.primary}77`,
              padding: '2px 10px',
              borderRadius: 999,
              marginBottom: 4,
            }}
          >
            สกิล: {currentSkill.name}
          </div>

          <MonsterStage
            ref={stageRef}
            monsterId={monster.id}
            form={form}
            width={270}
            height={260}
            interactive
            onTap={() => soundManager.playClick()}
          />

          <div style={{ width: '100%', marginTop: 8 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.85rem',
                marginBottom: 6,
                color: '#e2e8f0',
              }}
            >
              <span>พลังวิวัฒนาการ</span>
              <span>
                {nextThreshold ? `${score} / ${nextThreshold} คะแนน` : 'ร่างสุดยอดแล้ว! ★'}
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        {/* Center: Math Question & Choices */}
        <div className="glass-card" style={{ padding: 24 }}>
          {question ? (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <span
                  className="element-dot"
                  style={{
                    background: `${OP_META[question.op].color}30`,
                    color: '#fff',
                    fontSize: '0.88rem',
                    padding: '4px 12px',
                  }}
                >
                  หมวด{OP_META[question.op].label} • ระดับ {question.difficulty}
                </span>
                <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
                  กดปุ่ม 1–4 บนคีย์บอร์ดได้
                </span>
              </div>

              <CameraAnswers
                questions={[answeredQuestionId === question.id ? null : question]}
                onAnswer={(_, index) => answer(index)}
              />
              <div className="question-box">{question.question}</div>

              <div className="choices-grid">
                {question.choices.map((choice, idx) => {
                  const locked = answeredQuestionId === question.id;
                  let cls = 'choice-btn';
                  if (locked && lastResult) {
                    if (idx === lastResult.correctIndex) cls += ' correct';
                    else if (idx === lastResult.selectedIndex && !lastResult.correct) cls += ' wrong';
                  }
                  return (
                    <button
                      key={idx}
                      disabled={locked}
                      className={cls}
                      data-selected={selected[0]?.index === idx}
                      onClick={() => answer(idx)}
                    >
                      <span
                        style={{
                          fontSize: '0.9rem',
                          opacity: 0.7,
                          background: 'rgba(0,0,0,0.25)',
                          padding: '2px 8px',
                          borderRadius: 8,
                        }}
                      >
                        {choiceLabel(idx)}
                      </span>
                      {choice.toLocaleString('en-US')}
                    </button>
                  );
                })}
              </div>

              {/* Feedback strip */}
              <div style={{ minHeight: 34, marginTop: 14, textAlign: 'center', fontWeight: 700 }}>
                {answeredQuestionId === question.id && lastResult && (
                  <span style={{ color: lastResult.correct ? '#4ade80' : '#fca5a5', fontSize: '1.08rem' }}>
                    {lastResult.correct
                      ? `ถูกต้อง! +${lastResult.delta} คะแนน`
                      : lastResult.delta < 0
                      ? 'ผิดครบ 2 ครั้ง หัก 1 คะแนน สู้ต่อไปนะ!'
                      : 'ยังไม่ถูกนะ ลองข้อต่อไป!'}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
              กำลังเตรียมโจทย์ข้อถัดไป...
            </div>
          )}
        </div>

        {/* Right: Live Multiplayer Leaderboard */}
        {showLeaderboard && (
          <div className="glass-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 12 }}>
              <Trophy size={18} color="#facc15" />
              อันดับสดในห้อง
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sortedPlayers.map((p, idx) => {
                const m = getMonster(p.monster);
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 12,
                      background:
                        p.id === myPlayerId
                          ? 'rgba(250, 204, 21, 0.16)'
                          : 'rgba(15, 23, 42, 0.6)',
                    }}
                  >
                    <span style={{ width: 20, fontWeight: 800, color: '#fde047' }}>#{idx + 1}</span>
                    <img
                      src={m.sprites[p.form]}
                      alt={m.name}
                      style={{ width: 32, height: 32, objectFit: 'contain' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>ร่าง {p.form + 1}</div>
                    </div>
                    <span style={{ fontWeight: 800, color: '#4ade80' }}>{p.score}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
