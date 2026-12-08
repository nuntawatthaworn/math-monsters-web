import React, { useEffect, useRef, useState } from 'react';
import { Loader2, LogIn, Play, Sparkles, Swords, Users, Wifi, Zap } from 'lucide-react';
import { MONSTERS } from '../../shared/monsters';
import { MonsterStage, type MonsterStageHandle } from '../components/MonsterStage';
import { soundManager } from '../engine/soundManager';

export type ServerStatus = 'connecting' | 'waking' | 'online';

export type PendingRoomAction =
  | { type: 'create'; name: string; isSolo: boolean }
  | { type: 'join'; code: string; name: string };

interface HomeScreenProps {
  initialRoomCode?: string;
  errorMessage: string | null;
  serverStatus: ServerStatus;
  wakingSeconds: number;
  pendingAction: PendingRoomAction | null;
  onCancelPending: () => void;
  onCreateRoom: (name: string, isSolo: boolean) => void;
  onJoinRoom: (code: string, name: string) => void;
  onLocalDuel: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  initialRoomCode = '',
  errorMessage,
  serverStatus,
  wakingSeconds,
  pendingAction,
  onCancelPending,
  onCreateRoom,
  onJoinRoom,
  onLocalDuel,
}) => {
  const [name, setName] = useState(() => localStorage.getItem('mm_name') || '');
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [showcaseIdx, setShowcaseIdx] = useState(() =>
    Math.floor(Math.random() * MONSTERS.length)
  );
  const [showcaseForm, setShowcaseForm] = useState(3);
  const stageRef = useRef<MonsterStageHandle | null>(null);

  useEffect(() => {
    if (initialRoomCode) setRoomCode(initialRoomCode);
  }, [initialRoomCode]);

  const featured = MONSTERS[showcaseIdx % MONSTERS.length];

  const saveName = (n: string) => {
    setName(n);
    localStorage.setItem('mm_name', n);
  };

  const handleCycleMonster = () => {
    soundManager.playClick();
    setShowcaseIdx((prev) => {
      if (MONSTERS.length <= 1) return 0;
      const offset = 1 + Math.floor(Math.random() * (MONSTERS.length - 1));
      return (prev + offset) % MONSTERS.length;
    });
    stageRef.current?.triggerAction('cheer');
  };

  return (
    <div className="container">
      <div className="home-grid">
        {/* Left: Hero & Controls */}
        <div>
          <div className="hero-badge">
            <Sparkles size={16} />
            Math Monsters • Web Edition
          </div>
          <h1 className="hero-title">คิดเลขปั้นมอนสเตอร์ ประลองสุดมันส์บนเว็บ!</h1>
          <p className="hero-sub">
            เลือกมอนสเตอร์คู่ใจจากทั้งหมด {MONSTERS.length} ตัว ตอบโจทย์คณิตศาสตร์สะสมคะแนนเพื่อวิวัฒนาการ 4 ร่าง
            แล้วส่งมอนสเตอร์ลงสนามประลองพร้อมสกิลธาตุสุดอลังการ เล่นได้ทั้งคนเดียวและยกห้องเรียน!
          </p>

          <div className="glass-card" style={{ padding: 24 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <label
                style={{
                  fontSize: '0.95rem',
                  color: '#cbd5e1',
                  fontWeight: 600,
                }}
              >
                ชื่อผู้เล่น / ชื่อนักเรียน
              </label>

              {serverStatus === 'online' && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.8rem',
                    color: '#4ade80',
                    fontWeight: 600,
                  }}
                >
                  <Wifi size={13} />
                  เซิร์ฟเวอร์พร้อมเล่น
                </span>
              )}
            </div>

            {serverStatus === 'waking' && (
              <div className="wake-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <Loader2 size={18} className="spin-icon" color="#fde047" />
                  <div style={{ fontWeight: 700, color: '#fef08a', fontSize: '0.95rem' }}>
                    กำลังปลุกเหล่ามอนสเตอร์...{' '}
                    {wakingSeconds > 0 ? `(${wakingSeconds} วินาที)` : ''}
                  </div>
                </div>
                <div style={{ fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                  {pendingAction
                    ? '✨ รับคำสั่งแล้ว! พอเซิร์ฟเวอร์ตื่นปุ๊บ ระบบจะพาเข้าเกมให้อัตโนมัติทันทีจ้า'
                    : 'เซิร์ฟเวอร์กำลังตื่นสำหรับคนแรก (~20–40 วินาที) พิมพ์ชื่อแล้วกดปุ่มเข้าเล่นรอไว้ได้เลย!'}
                </div>
                <div className="wake-progress-track">
                  <div
                    className="wake-progress-fill"
                    style={{ width: `${Math.min(94, Math.max(12, Math.round((wakingSeconds / 35) * 92)))}%` }}
                  />
                </div>
                {pendingAction && (
                  <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                      onClick={onCancelPending}
                    >
                      ยกเลิกคำสั่งรอ
                    </button>
                  </div>
                )}
              </div>
            )}

            <input
              className="input-field"
              placeholder="พิมพ์ชื่อของคุณ เช่น น้องต้น, ครูบีม..."
              value={name}
              maxLength={20}
              onChange={(e) => saveName(e.target.value)}
              style={{ marginBottom: 16 }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
              <button
                className="btn-green"
                disabled={Boolean(pendingAction)}
                onClick={() => {
                  soundManager.playClick();
                  onCreateRoom(name || 'นักสู้คณิต', true);
                }}
              >
                {pendingAction?.type === 'create' && pendingAction.isSolo ? (
                  <Loader2 size={18} className="spin-icon" />
                ) : (
                  <Play size={18} />
                )}
                โหมดฝึกคนเดียว
              </button>
              <button
                className="btn-primary"
                disabled={Boolean(pendingAction)}
                onClick={() => {
                  soundManager.playClick();
                  onCreateRoom(name || 'หัวหน้าห้อง', false);
                }}
              >
                {pendingAction?.type === 'create' && !pendingAction.isSolo ? (
                  <Loader2 size={18} className="spin-icon" />
                ) : (
                  <Users size={18} />
                )}
                สร้างห้องเรียน
              </button>
            </div>

            <button
              className="btn-blue"
              style={{ width: '100%', marginBottom: 18 }}
              onClick={() => {
                soundManager.playClick();
                onLocalDuel();
              }}
            >
              <Swords size={18} />
              เล่นจอเดียว 2 คน (ไม่ต้องใช้เน็ต)
            </button>

            <div
              style={{
                borderTop: '1px solid rgba(255,255,255,0.1)',
                paddingTop: 16,
                display: 'flex',
                gap: 10,
              }}
            >
              <input
                className="input-field"
                placeholder="ใส่รหัสห้อง 4 ตัว (เช่น M4TH)"
                value={roomCode}
                maxLength={6}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}
              />
              <button
                className="btn-blue"
                style={{ whiteSpace: 'nowrap' }}
                disabled={roomCode.trim().length < 3 || Boolean(pendingAction)}
                onClick={() => {
                  soundManager.playClick();
                  onJoinRoom(roomCode, name || 'ผู้ท้าชิง');
                }}
              >
                {pendingAction?.type === 'join' ? (
                  <Loader2 size={18} className="spin-icon" />
                ) : (
                  <LogIn size={18} />
                )}
                เข้าห้อง
              </button>
            </div>

            {errorMessage && (
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.5)',
                  color: '#fecaca',
                  fontSize: '0.92rem',
                }}
              >
                {errorMessage}
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive Animated Monster Showcase */}
        <div
          className="glass-card"
          style={{
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: 4 }}>
            คลิกที่ตัวมอนสเตอร์เพื่อทักทาย!
          </div>
          <MonsterStage
            ref={stageRef}
            monsterId={featured.id}
            form={showcaseForm}
            width={300}
            height={300}
            interactive
            onTap={() => soundManager.playCorrect(2)}
          />
          <div style={{ fontSize: '1.4rem', fontWeight: 700, marginTop: 4 }}>{featured.name}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {[0, 1, 2, 3].map((f) => (
              <button
                key={f}
                className={`btn-chip ${showcaseForm === f ? 'active' : ''}`}
                onClick={() => {
                  soundManager.playClick();
                  setShowcaseForm(f);
                  stageRef.current?.triggerAction('cheer');
                }}
              >
                ร่าง {f + 1}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button
              className="btn-ghost"
              onClick={() => {
                stageRef.current?.triggerAction('attack');
              }}
            >
              <Zap size={16} />
              ดูท่าโจมตี
            </button>
            <button className="btn-ghost" onClick={handleCycleMonster}>
              สุ่มมอนสเตอร์ตัวอื่น
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
