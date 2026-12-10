import React, { useEffect } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { getMonster } from '../../shared/monsters';
import type { RoomSnapshot } from '../../shared/types';
import { BattleArenaCanvas } from '../components/BattleArenaCanvas';
import { soundManager } from '../engine/soundManager';

interface BattleScreenProps {
  room: RoomSnapshot;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({ room }) => {
  useEffect(() => {
    soundManager.startMatchMusic('battle');
    return () => soundManager.stopMusic();
  }, []);

  const battle = room.battleState;
  if (!battle || !battle.match) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: 80 }}>
        กำลังเตรียมลานประลอง...
      </div>
    );
  }

  const { standings, match } = battle;
  const byId = new Map(standings.map((s) => [s.id, s]));
  const left = byId.get(match.leftId) ?? standings[standings.length - 1];
  const right = byId.get(match.rightId) ?? standings[0];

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

  return (
    <div className="container">
      <div className="battle-stage-wrap">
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
        <BattleArenaCanvas leftFighter={left} rightFighter={right} match={match} />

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
