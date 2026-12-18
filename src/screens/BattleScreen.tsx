import React, { useState, useEffect } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { getMonster } from '../../shared/monsters';
import { MONSTERS } from '../../shared/monsters';
import type { BattlePublicState, RoomSnapshot, StandingEntry } from '../../shared/types';
import { BattleArenaCanvas } from '../components/BattleArenaCanvas';

interface BattleScreenProps {
  room: RoomSnapshot;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({ room }) => {
  const battle = room.battleState;
  if (!battle || !battle.match) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: 80 }}>
        กำลังเตรียมลานประลอง...
      </div>
    );
  }
  return <BattleView battle={{ ...battle, match: battle.match }} />;
};

// Hooks must not run after an early return: the stage can change from 'order' to a match mid-battle.
const BattleView: React.FC<{ battle: BattlePublicState & { match: NonNullable<BattlePublicState['match']> } }> = ({ battle }) => {
  const IS_DEV = import.meta.env.DEV;

  const { standings, match } = battle;
  const byId = new Map(standings.map((s) => [s.id, s]));
  const left = byId.get(match.leftId) ?? standings[standings.length - 1];
  const right = byId.get(match.rightId) ?? standings[0];

  // ---------- Dev-only battle lab ----------
  const [dev, setDev] = useState<{
    open: boolean;
    monsterId: string;
    form: number;
    side: 'left' | 'right';
    forceClash: boolean;
    testSkill: boolean;
  }>({
    open: false,
    monsterId: left.monster,
    form: left.form,
    side: 'left',
    forceClash: false,
    testSkill: false,
  });

  // Reset one-shot test trigger after it has been consumed by the canvas.
  useEffect(() => {
    if (!IS_DEV || !dev.testSkill) return;
    const t = setTimeout(() => setDev((d) => ({ ...d, testSkill: false })), 80);
    return () => clearTimeout(t);
  }, [IS_DEV, dev.testSkill]);

  if (match.stage === 'order') {
    return (
      <div className="container" style={{ maxWidth: 720, textAlign: 'center', paddingTop: 32 }}>
        <div className="hero-badge" style={{ marginBottom: 16 }}>
          <Swords size={16} />
          เข้าสู่ลานประลองไต่ระดับ!
        </div>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 20 }}>
          ลำดับผู้เข้าแข่งขัน (ไต่จากท้ายสุดขึ้นไปท้าชิงอันดับ 1)
        </h2>
        <div className="glass-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {standings.map((s) => {
            const m = getMonster(s.monster);
            return (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '10px 16px',
                  borderRadius: 14,
                  background: 'rgba(15, 23, 42, 0.72)',
                }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fde047', width: 38 }}>
                  #{s.rank}
                </span>
                <img
                  src={m.sprites[s.form]}
                  alt={m.name}
                  style={{ width: 52, height: 52, objectFit: 'contain' }}
                />
                <div style={{ textAlign: 'left', flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>{s.name}</div>
                  <div style={{ fontSize: '0.86rem', color: '#94a3b8' }}>
                    {m.name} • ร่าง {s.form + 1}
                  </div>
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.2rem', color: '#4ade80' }}>
                  {s.score} คะแนน
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const leftMon = getMonster(left.monster);
  const rightMon = getMonster(right.monster);
  const leftSkill = leftMon.skills[left.form];
  const rightSkill = rightMon.skills[right.form];
  const winner = match.winnerId ? byId.get(match.winnerId) : null;

  const devFighterBase = dev.side === 'left' ? left : right;
  const devOverride = IS_DEV
    ? {
        side: dev.side,
        fighter: { ...devFighterBase, monster: dev.monsterId, form: dev.form },
      }
    : undefined;

  return (
    <div className="container">
      <div className="battle-stage-wrap" style={{ position: 'relative' }}>
        {/* Dev Control Panel */}
        {IS_DEV && dev.open && (
          <div style={{
            position: 'absolute',
            top: 12,
            left: 12,
            zIndex: 600,
            minWidth: 250,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '1px solid var(--card-border)',
            borderRadius: 16,
            padding: 14,
            color: '#fff',
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
            backdropFilter: 'blur(12px)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ color: '#fde047', fontWeight: 800, fontSize: '0.85rem' }}>⚙️ Dev Lab</span>
              <button
                onClick={() => setDev((d) => ({ ...d, open: false }))}
                style={{
                  background: 'transparent', border: '1px solid rgba(255,255,255,0.3)',
                  color: '#cbd5e1', borderRadius: 8, padding: '2px 8px', fontSize: '0.8rem', cursor: 'pointer',
                }}
              >
                ปิด
              </button>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: 6 }}>
                มอนสเตอร์
              </label>
              <select
                value={dev.monsterId}
                onChange={(e) => setDev((d) => ({ ...d, monsterId: e.target.value }))}
                style={{
                  width: '100%', background: '#0b1026', border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 10, padding: '6px 10px', color: '#fff', fontSize: '0.85rem',
                }}
              >
                {MONSTERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} <span style={{ color: '#64748b', fontWeight: 400 }}>({m.element})</span>
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: 6 }}>
                ร่าง
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[1, 2, 3, 4].map((f) => (
                  <button
                    key={f}
                    onClick={() => setDev((d) => ({ ...d, form: f - 1 }))}
                    style={{
                      flex: 1, padding: '6px 4px', borderRadius: 10, fontSize: '0.85rem', fontWeight: 700,
                      cursor: 'pointer',
                      border: `1px solid ${dev.form === f - 1 ? '#fde047' : 'rgba(255,255,255,0.2)'}`,
                      background: dev.form === f - 1 ? 'rgba(250,204,21,0.15)' : '#0b1026',
                      color: dev.form === f - 1 ? '#fde047' : '#cbd5e1',
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 10, display: 'flex', gap: 6 }}>
              <button
                onClick={() => setDev((d) => ({ ...d, side: 'left' }))}
                style={{
                  flex: 1, padding: '6px 4px', borderRadius: 10, fontSize: '0.85rem', fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${dev.side === 'left' ? '#fde047' : 'rgba(255,255,255,0.2)'}`,
                  background: dev.side === 'left' ? 'rgba(250,204,21,0.15)' : '#0b1026',
                  color: dev.side === 'left' ? '#fde047' : '#cbd5e1',
                }}
              >
                ซ้าย
              </button>
              <button
                onClick={() => setDev((d) => ({ ...d, side: 'right' }))}
                style={{
                  flex: 1, padding: '6px 4px', borderRadius: 10, fontSize: '0.85rem', fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${dev.side === 'right' ? '#fde047' : 'rgba(255,255,255,0.2)'}`,
                  background: dev.side === 'right' ? 'rgba(250,204,21,0.15)' : '#0b1026',
                  color: dev.side === 'right' ? '#fde047' : '#cbd5e1',
                }}
              >
                ขวา
              </button>
            </div>

            <div style={{ marginBottom: 10 }}>
              <button
                onClick={() => setDev((d) => ({ ...d, forceClash: !dev.forceClash }))}
                style={{
                  width: '100%', padding: '8px 10px', borderRadius: 10, fontSize: '0.85rem', fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${dev.forceClash ? '#fde047' : 'rgba(255,255,255,0.2)'}`,
                  background: dev.forceClash ? 'rgba(250,204,21,0.15)' : '#0b1026',
                  color: dev.forceClash ? '#fde047' : '#cbd5e1',
                }}
              >
                {dev.forceClash ? 'ยกเลิกบังคับ Clash' : 'บังคับสนามเป็น Clash'}
              </button>
            </div>

            <button
              onClick={() => setDev((d) => ({ ...d, testSkill: true }))}
              style={{
                width: '100%', marginTop: 6, padding: '10px 12px', borderRadius: 12, fontSize: '0.95rem',
                fontWeight: 800, cursor: 'pointer',
                background: 'linear-gradient(180deg, #fde047 0%, #eab308 100%)',
                color: '#1e1b4b', boxShadow: '0 5px 0 #a16207',
                border: 'none',
              }}
            >
              🔥 ทดสอบสกิล
            </button>
            <div style={{ marginTop: 10, fontSize: '0.7rem', color: '#64748b', lineHeight: 1.4 }}>
              Dev mode only — จำลองสกิลบนสนาม ไม่ส่งไปเซิร์ฟเวอร์
            </div>
          </div>
        )}

        {/* Match Header */}
        <div className="hero-badge" style={{ marginBottom: 0 }}>
          <Swords size={16} />
          คู่ที่ {match.matchIndex} / {match.totalMatches} •{' '}
          {match.stage === 'intro'
            ? 'เตรียมพร้อมปะทะ!'
            : match.stage === 'clash'
            ? 'ประชันสกิลประจำร่าง!'
            : `ผู้ชนะคือ ${winner?.name ?? ''}!`}
        </div>

        {/* VS Fighter Cards */}
        <div className="vs-bar">
          <div
            className="glass-card"
            style={{
              padding: '12px 18px',
              borderColor:
                match.stage === 'outro' && match.winnerId === left.id
                  ? '#facc15'
                  : 'rgba(255,255,255,0.14)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{left.name}</div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
              {leftMon.name} (ร่าง {left.form + 1}) • สกิล:{' '}
              <span style={{ color: leftSkill.secondary, fontWeight: 700 }}>
                {leftSkill.name}
              </span>
            </div>
            <div style={{ fontWeight: 800, color: '#4ade80', marginTop: 4 }}>
              พลัง {left.score} คะแนน
            </div>
          </div>

          <div
            style={{
              fontFamily: 'Fredoka, sans-serif',
              fontSize: '2rem',
              fontWeight: 800,
              color: '#facc15',
              textShadow: '0 4px 16px rgba(250,204,21,0.5)',
            }}
          >
            VS
          </div>

          <div
            className="glass-card"
            style={{
              padding: '12px 18px',
              textAlign: 'right',
              borderColor:
                match.stage === 'outro' && match.winnerId === right.id
                  ? '#facc15'
                  : 'rgba(255,255,255,0.14)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{right.name}</div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
              {rightMon.name} (ร่าง {right.form + 1}) • สกิล:{' '}
              <span style={{ color: rightSkill.secondary, fontWeight: 700 }}>
                {rightSkill.name}
              </span>
            </div>
            <div style={{ fontWeight: 800, color: '#4ade80', marginTop: 4 }}>
              พลัง {right.score} คะแนน
            </div>
          </div>
        </div>

        {/* Animated 2D Battle Canvas */}
        <BattleArenaCanvas
          leftFighter={left}
          rightFighter={right}
          match={match}
          devOverride={devOverride}
          devForceStage={IS_DEV && dev.forceClash ? 'clash' : undefined}
          devTestSkill={IS_DEV && dev.testSkill}
        />

        {match.stage === 'outro' && winner && (
          <div className="evolve-banner" style={{ minWidth: 320 }}>
            <Trophy size={18} style={{ display: 'inline', marginRight: 6 }} />
            {winner.name} ชนะการประลอง!
          </div>
        )}
      </div>
    </div>
  );
};
