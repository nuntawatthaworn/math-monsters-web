import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Crown,
  Flame,
  LogOut,
  Play,
  QrCode,
  Search,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  CONFIG,
  ELEMENT_META,
  FORM_LABELS,
  OP_META,
  type ElementType,
  type MathOp,
} from '../../shared/config';
import { getMonster, MONSTERS } from '../../shared/monsters';
import type { RoomSnapshot } from '../../shared/types';
import { DurationPicker } from '../components/DurationPicker';
import { MonsterStage, type MonsterStageHandle } from '../components/MonsterStage';
import { SkillDetailModal } from '../components/SkillDetailModal';
import { soundManager } from '../engine/soundManager';

interface LobbyScreenProps {
  room: RoomSnapshot;
  myPlayerId: string;
  onSelectMonster: (monsterId: string) => void;
  onSetDuration: (minutes: number) => void;
  onToggleOp: (op: MathOp) => void;
  onStartGame: () => void;
  onLeave: () => void;
}

const ELEMENT_FILTERS: ('all' | ElementType)[] = [
  'all',
  'fire',
  'water',
  'nature',
  'thunder',
  'ice',
  'earth',
  'wind',
  'light',
  'dark',
];

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  myPlayerId,
  onSelectMonster,
  onSetDuration,
  onToggleOp,
  onStartGame,
  onLeave,
}) => {
  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [previewForm, setPreviewForm] = useState(0);
  const [skillModalMonsterId, setSkillModalMonsterId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const stageRef = useRef<MonsterStageHandle | null>(null);

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = room.hostId === myPlayerId;
  const selectedMonster = getMonster(me?.monster);
  const elMeta = ELEMENT_META[selectedMonster.element];
  const previewSkill = selectedMonster.skills[previewForm];

  const baseOrigin = useMemo(() => {
    const customShort = (import.meta.env.VITE_SHORT_URL || '').trim().replace(/\/+$/, '');
    return customShort || window.location.origin;
  }, []);

  const inviteUrl = `${baseOrigin}?room=${room.code}`;
  const displayHost = baseOrigin.replace(/^https?:\/\//i, '');

  useEffect(() => {
    if (room.isSolo) return;
    let cancelled = false;
    QRCode.toDataURL(inviteUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inviteUrl, room.isSolo]);

  const filteredMonsters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MONSTERS.filter((m) => {
      if (elementFilter !== 'all' && m.element !== elementFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, elementFilter]);

  const copyInviteLink = () => {
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleTestEvolve = () => {
    const next = (previewForm + 1) % 4;
    if (next > previewForm) {
      stageRef.current?.triggerEvolution(previewForm, next);
    } else {
      soundManager.playClick();
    }
    setPreviewForm(next);
  };

  return (
    <div className="container">
      {/* Header Bar */}
      <div className="glass-card lobby-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={onLeave}>
            <LogOut size={16} />
            ออก
          </button>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              {room.isSolo ? 'โหมดฝึกคนเดียว' : 'ล็อบบี้ห้องเรียน'}
            </div>
            <div style={{ fontSize: '0.88rem', color: '#94a3b8' }}>
              เลือกมอนสเตอร์คู่ใจและตั้งค่าโจทย์ก่อนเริ่มเกม
            </div>
          </div>
        </div>

        {!room.isSolo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="room-code-box">
              <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>รหัสห้อง</span>
              <span className="room-code-text">{room.code}</span>
            </div>
            <button
              className="btn-primary"
              style={{ padding: '9px 15px', fontSize: '0.92rem' }}
              onClick={() => {
                soundManager.playClick();
                setShowQrModal(true);
              }}
            >
              <QrCode size={17} />
              QR เข้าห้อง
            </button>
            <button className="btn-ghost" onClick={copyInviteLink}>
              {copied ? <Check size={16} color="#4ade80" /> : <Copy size={16} />}
              {copied ? 'คัดลอกลิงก์แล้ว' : 'แชร์ลิงก์'}
            </button>
          </div>
        )}
      </div>

      <div className="lobby-layout">
        {/* Left Column: Selected Monster Preview + Action Tester + Room Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '1.35rem', fontWeight: 800 }}>{selectedMonster.name}</span>
              <span
                className="element-dot"
                style={{ background: elMeta.primary, color: '#0f172a' }}
              >
                ธาตุ{elMeta.label}
              </span>
            </div>

            <MonsterStage
              key={selectedMonster.id}
              ref={stageRef}
              monsterId={selectedMonster.id}
              form={previewForm}
              width={260}
              height={240}
              interactive
              onTap={() => soundManager.playCorrect(1)}
            />

            <div style={{ fontSize: '0.88rem', color: '#e2e8f0', marginBottom: 4 }}>
              {FORM_LABELS[previewForm]}
            </div>
            <div
              style={{
                fontSize: '0.84rem',
                fontWeight: 700,
                color: previewSkill.secondary,
                background: 'rgba(15, 23, 42, 0.55)',
                border: `1px solid ${previewSkill.primary}88`,
                padding: '3px 12px',
                borderRadius: 999,
                marginBottom: 10,
              }}
            >
              สกิล: {previewSkill.name}
            </div>

            {/* Stage Preview Switcher */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              {[0, 1, 2, 3].map((f) => (
                <button
                  key={f}
                  className={`btn-chip ${previewForm === f ? 'active' : ''}`}
                  onClick={() => {
                    if (f > previewForm) {
                      stageRef.current?.triggerEvolution(previewForm, f);
                    } else {
                      soundManager.playClick();
                    }
                    setPreviewForm(f);
                  }}
                >
                  ร่าง {f + 1}
                </button>
              ))}
            </div>

            {/* Action Test Buttons */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                className="btn-ghost"
                style={{ fontSize: '0.82rem', padding: '6px 10px' }}
                onClick={() => {
                  soundManager.playCorrect(2);
                  stageRef.current?.triggerAction('cheer');
                }}
              >
                <Sparkles size={14} /> ดีใจ
              </button>
              <button
                className="btn-ghost"
                style={{ fontSize: '0.82rem', padding: '6px 10px' }}
                onClick={() => {
                  stageRef.current?.triggerAction('attack');
                }}
              >
                <Swords size={14} /> โจมตี
              </button>
              <button
                className="btn-ghost"
                style={{ fontSize: '0.82rem', padding: '6px 10px' }}
                onClick={() => {
                  soundManager.playWrong();
                  stageRef.current?.triggerAction('hit');
                }}
              >
                <Zap size={14} /> โดนชน
              </button>
              <button
                className="btn-ghost"
                style={{
                  fontSize: '0.82rem',
                  padding: '6px 10px',
                  borderColor: 'rgba(250,204,21,0.55)',
                  color: '#fde047',
                }}
                onClick={handleTestEvolve}
              >
                <Flame size={14} /> {previewForm === 3 ? 'กลับร่าง 1' : 'ลองเปลี่ยนร่าง!'}
              </button>
            </div>
          </div>

          {/* Settings Card */}
          <div className="glass-card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>
              ตั้งค่าเกม {isHost ? '(คุณคือหัวหน้าห้อง)' : '(รอหัวหน้าห้องตั้งค่า)'}
            </div>

            <div style={{ fontSize: '0.88rem', color: '#94a3b8', marginBottom: 6 }}>
              เวลาทำโจทย์ (นาที)
            </div>
            <div style={{ marginBottom: 14 }}>
              <DurationPicker value={room.settings.durationMinutes} disabled={!isHost} onChange={onSetDuration} />
            </div>

            <div style={{ fontSize: '0.88rem', color: '#94a3b8', marginBottom: 6 }}>
              หมวดโจทย์คณิตศาสตร์ (เลือกได้หลายหมวด)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
              {CONFIG.QUESTION_OPS.map((op) => {
                const active = room.settings.ops.includes(op);
                const meta = OP_META[op];
                return (
                  <button
                    key={op}
                    disabled={!isHost}
                    onClick={() => {
                      soundManager.playClick();
                      onToggleOp(op);
                    }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 12,
                      fontWeight: 700,
                      border: active ? `2px solid ${meta.color}` : '1.5px solid rgba(255,255,255,0.12)',
                      background: active ? `${meta.color}28` : 'rgba(15,23,42,0.55)',
                      color: active ? '#fff' : '#94a3b8',
                    }}
                  >
                    {meta.symbol} {meta.label}
                  </button>
                );
              })}
            </div>

            {isHost ? (
              <button
                className="btn-green"
                style={{ width: '100%', fontSize: '1.15rem', padding: '14px 20px' }}
                onClick={() => {
                  soundManager.playVictory();
                  onStartGame();
                }}
              >
                <Play size={20} />
                เริ่มเกมเลย!
              </button>
            ) : (
              <div
                style={{
                  textAlign: 'center',
                  padding: 12,
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.06)',
                  color: '#cbd5e1',
                }}
              >
                รอหัวหน้าห้องกดเริ่มเกม...
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Players + 40 Monster Picker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Players in Room */}
          <div className="glass-card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 10,
              }}
            >
              <div style={{ fontWeight: 700 }}>
                ผู้เล่นในห้อง ({room.players.length}/{CONFIG.MAX_PLAYERS})
              </div>
              {!room.isSolo && (
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                  เข้าเว็บ <strong style={{ color: '#fde047' }}>{displayHost}</strong> • รหัส{' '}
                  <strong style={{ color: '#fde047', letterSpacing: '0.08em' }}>{room.code}</strong>
                </div>
              )}
            </div>

            {!room.isSolo && qrDataUrl && room.players.length <= 2 && (
              <div className="qr-inline-banner">
                <button
                  type="button"
                  className="qr-thumb-btn"
                  onClick={() => setShowQrModal(true)}
                  title="คลิกเพื่อขยาย QR Code เต็มจอ"
                >
                  <img src={qrDataUrl} alt={`QR เข้าห้อง ${room.code}`} width={76} height={76} />
                </button>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fef08a', marginBottom: 2 }}>
                    ชวนเพื่อนหรือนักเรียนเข้าห้องง่ายๆ!
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                    สแกน QR Code นี้เพื่อเด้งเข้าห้อง <strong>{room.code}</strong> ทันที ไม่ต้องพิมพ์ชื่อเว็บเอง
                    (กดที่รูป QR เพื่อขยายใหญ่ขึ้นจอโปรเจกเตอร์ได้)
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {room.players.map((p) => {
                const m = getMonster(p.monster);
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 12px 6px 8px',
                      borderRadius: 999,
                      background:
                        p.id === myPlayerId
                          ? 'rgba(250, 204, 21, 0.2)'
                          : 'rgba(15, 23, 42, 0.7)',
                      border:
                        p.id === myPlayerId
                          ? '1.5px solid #facc15'
                          : '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <img
                      src={m.sprites[0]}
                      alt={m.name}
                      style={{ width: 32, height: 32, objectFit: 'contain' }}
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{p.name}</span>
                    {p.isHost && <Crown size={14} color="#facc15" />}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card" style={{ padding: 18 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 12,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>
                เลือกมอนสเตอร์ ({filteredMonsters.length} ตัว)
              </div>
              <div style={{ position: 'relative', width: 210 }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
                />
                <input
                  className="input-field"
                  placeholder="ค้นหาชื่อมอนสเตอร์..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ padding: '7px 12px 7px 34px', fontSize: '0.88rem' }}
                />
              </div>
            </div>

            {/* Element Filter */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {ELEMENT_FILTERS.map((el) => (
                <button
                  key={el}
                  className={`btn-chip ${elementFilter === el ? 'active' : ''}`}
                  onClick={() => setElementFilter(el)}
                >
                  {el === 'all' ? 'ทั้งหมด' : ELEMENT_META[el].label}
                </button>
              ))}
            </div>

            <div className="monster-grid">
              {filteredMonsters.map((m) => {
                const isSelected = m.id === selectedMonster.id;
                const meta = ELEMENT_META[m.element];
                return (
                  <button
                    key={m.id}
                    className={`monster-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      soundManager.playClick();
                      onSelectMonster(m.id);
                      stageRef.current?.triggerAction('cheer');
                    }}
                    style={{ position: 'relative' }}
                  >
                    <img src={m.sprites[previewForm]} alt={m.name} loading="lazy" />
                    <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{m.name}</span>
                    <span
                      className="element-dot"
                      style={{ background: `${meta.primary}30`, color: meta.secondary }}
                    >
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      aria-label={`ดูสกิล ${m.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        soundManager.playClick();
                        setSkillModalMonsterId(m.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        zIndex: 2,
                        background: 'rgba(250, 204, 21, 0.9)',
                        border: 'none',
                        color: '#1e1b4b',
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        fontWeight: 800,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
                      }}
                    >
                      ⚡
                    </button>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Classroom / Projector QR Invite Modal */}
      {!room.isSolo && showQrModal && (
        <div
          className="qr-modal-backdrop"
          onClick={() => setShowQrModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="สแกน QR Code เข้าห้องเรียน"
        >
          <div className="glass-card qr-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="qr-modal-close"
              onClick={() => setShowQrModal(false)}
              aria-label="ปิดหน้าต่าง QR Code"
            >
              <X size={20} />
            </button>

            <div style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 4 }}>
              สแกนเข้าห้องประลอง!
            </div>
            <div style={{ fontSize: '0.92rem', color: '#cbd5e1', marginBottom: 16 }}>
              ใช้กล้องมือถือหรือแท็บเล็ตสแกนเพื่อเข้าห้องนี้ทันที
            </div>

            {qrDataUrl && (
              <div className="qr-modal-frame">
                <img src={qrDataUrl} alt={`QR Code ห้อง ${room.code}`} width={250} height={250} />
              </div>
            )}

            <div className="qr-modal-info">
              <div style={{ fontSize: '0.86rem', color: '#94a3b8' }}>หรือพิมพ์ชื่อเว็บสั้นๆ</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff', margin: '2px 0 10px' }}>
                {displayHost}
              </div>
              <div style={{ fontSize: '0.86rem', color: '#94a3b8' }}>แล้วใส่รหัสห้อง</div>
              <div className="room-code-text" style={{ fontSize: '2.3rem', marginTop: 2 }}>
                {room.code}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                width: '100%',
                marginTop: 16,
              }}
            >
              <span style={{ fontSize: '0.92rem', color: '#4ade80', fontWeight: 700 }}>
                เข้ามาแล้ว {room.players.length}/{CONFIG.MAX_PLAYERS} คน
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-ghost" onClick={copyInviteLink}>
                  {copied ? <Check size={16} color="#4ade80" /> : <Copy size={16} />}
                  {copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
                </button>
                <button className="btn-primary" onClick={() => setShowQrModal(false)}>
                  พร้อมแล้ว
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {skillModalMonsterId && (
        <SkillDetailModal
          monsterId={skillModalMonsterId}
          open
          onClose={() => setSkillModalMonsterId(null)}
        />
      )}
    </div>
  );
};
