import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, RotateCcw, Trophy } from 'lucide-react';
import { getMonster } from '../../shared/monsters';
import type { RoomSnapshot, TutorReview } from '../../shared/types';
import { MonsterStage } from '../components/MonsterStage';
import { soundManager } from '../engine/soundManager';

interface ResultsScreenProps {
  room: RoomSnapshot;
  myPlayerId: string;
  onReturnLobby: () => void;
  onTutorReview: () => Promise<TutorReview | null>;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  room,
  myPlayerId,
  onReturnLobby,
  onTutorReview,
}) => {
  const isHost = room.hostId === myPlayerId;
  const standings = room.standings;
  const playedVictory = useRef(false);
  const [review, setReview] = useState<TutorReview | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  async function loadReview() {
    setReviewStatus('loading');
    const result = await onTutorReview().catch(() => null);
    setReview(result);
    setReviewStatus(result ? 'idle' : 'error');
  }

  useEffect(() => {
    if (playedVictory.current) return;
    playedVictory.current = true;
    soundManager.playVictory();
  }, []);

  const first = standings[0];
  const second = standings[1];
  const third = standings[2];

  // Display order: 2nd (left), 1st (center), 3rd (right)
  const podiumOrder = [
    second ? { entry: second, place: 2 as const } : null,
    first ? { entry: first, place: 1 as const } : null,
    third ? { entry: third, place: 3 as const } : null,
  ].filter(Boolean) as { entry: (typeof standings)[0]; place: 1 | 2 | 3 }[];

  return (
    <div className="container" style={{ maxWidth: 920, textAlign: 'center' }}>
      <div className="hero-badge" style={{ marginTop: 10 }}>
        <Trophy size={16} />
        สรุปผลการประลอง Math Monsters
      </div>
      <h1 className="hero-title" style={{ marginBottom: 8 }}>
        ขอแสดงความยินดีกับแชมป์!
      </h1>

      {/* Podium */}
      <div className="podium-grid">
        {podiumOrder.map(({ entry, place }) => {
          const mon = getMonster(entry.monster);
          return (
            <div key={entry.id} className="podium-col">
              <MonsterStage
                monsterId={mon.id}
                form={entry.form}
                width={place === 1 ? 210 : 170}
                height={place === 1 ? 200 : 165}
                loopAction={place === 1 ? 'victory' : null}
              />
              <div className={`podium-block podium-${place}`}>
                <div style={{ fontSize: '1.5rem' }}>
                  {place === 1 ? '🥇 อันดับ 1' : place === 2 ? '🥈 อันดับ 2' : '🥉 อันดับ 3'}
                </div>
                <div style={{ fontSize: '1.08rem', marginTop: 2 }}>{entry.name}</div>
                <div style={{ fontSize: '0.88rem', opacity: 0.85 }}>
                  {entry.score} คะแนน • ร่าง {entry.form + 1}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Standings Table */}
      <div
        className="glass-card"
        style={{ padding: 20, maxWidth: 640, margin: '0 auto 24px', textAlign: 'left' }}
      >
        <div style={{ fontWeight: 700, marginBottom: 12 }}>ตารางคะแนนทั้งหมด</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {standings.map((s) => {
            const m = getMonster(s.monster);
            return (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 14px',
                  borderRadius: 12,
                  background:
                    s.id === myPlayerId
                      ? 'rgba(250, 204, 21, 0.18)'
                      : 'rgba(15, 23, 42, 0.65)',
                }}
              >
                <span style={{ fontWeight: 800, color: '#fde047', width: 32 }}>#{s.rank}</span>
                <img
                  src={m.sprites[s.form]}
                  alt={m.name}
                  style={{ width: 40, height: 40, objectFit: 'contain' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{s.name}</div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                    {m.name} • ร่าง {s.form + 1}
                  </div>
                </div>
                <div style={{ fontWeight: 800, color: '#4ade80' }}>{s.score} คะแนน</div>
              </div>
            );
          })}
        </div>
      </div>

      {room.canReviewMistake && (
        <section className="result-tutor" aria-label="ทบทวนโจทย์คณิต">
          {review ? (
            <div className="glass-card result-tutor-card" role="status">
              <h2>{review.source === 'ai' ? 'AI ติวเตอร์' : 'ทบทวนจากบทเรียน'}</h2>
              <p>{review.question}</p>
              <p>คุณตอบ {review.selectedAnswer.toLocaleString('en-US')} · คำตอบที่ถูก {review.correctAnswer.toLocaleString('en-US')}</p>
              <p className="result-tutor-equation">{review.equation}</p>
              <p>{review.explanation}</p>
              <small>บทเรียน{review.source === 'ai' ? 'ที่ใช้อ้างอิง' : ''} · {review.lesson}</small>
            </div>
          ) : (
            <button type="button" className="btn-ghost" disabled={reviewStatus === 'loading'} onClick={loadReview}>
              <BookOpen size={18} aria-hidden="true" />
              {reviewStatus === 'loading' ? 'กำลังเตรียมคำอธิบาย…' : 'ทบทวนข้อที่ตอบผิด'}
            </button>
          )}
          {reviewStatus === 'error' && <p role="status">เปิดคำอธิบายไม่ได้ ลองกดทบทวนอีกครั้ง</p>}
        </section>
      )}

      {isHost ? (
        <button
          className="btn-primary"
          style={{ padding: '14px 32px', fontSize: '1.15rem' }}
          onClick={() => {
            soundManager.playClick();
            onReturnLobby();
          }}
        >
          <RotateCcw size={20} />
          กลับล็อบบี้เพื่อเริ่มรอบใหม่
        </button>
      ) : (
        <div style={{ color: '#cbd5e1' }}>รอหัวหน้าห้องพากลับล็อบบี้เพื่อเริ่มรอบใหม่...</div>
      )}
    </div>
  );
};
