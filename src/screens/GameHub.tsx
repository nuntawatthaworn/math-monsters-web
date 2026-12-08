import React from 'react';
import type { AppUser } from '../data/auth';
import { GAMES, type GameDef } from '../games/registry';

const kindLabel = (g: GameDef) =>
  g.kinds.map((k) => (k === 'room' ? 'หลายเครื่อง' : 'หน้าจอเดียว')).join(' / ') +
  (g.players ? ` · ${g.players[0]}-${g.players[1]} คน` : '');

export const GameHub: React.FC<{
  user: AppUser;
  onPlay: (id: string) => void;
  onSignOut: () => void;
}> = ({ user, onPlay, onSignOut }) => (
  <div className="hub">
    <header className="hub-bar">
      <span className="hub-brand">Math Monsters</span>
      <div className="hub-user">
        <span className="hub-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span>
        <span className="hub-name">{user.name}</span>
        <button className="hub-out" onClick={onSignOut}>ออกจากระบบ</button>
      </div>
    </header>

    <div className="hub-layout">
      <picture className="hub-teacher">
        <source type="image/webp" srcSet="/assets/teacher-beam/reading-death-note.webp" />
        <img src="/assets/teacher-beam/reading-death-note.png" alt="ครูบีมกำลังอ่านหนังสือ DEATH NOTE"
          width={224} height={608} draggable={false} />
      </picture>
      <main className="hub-main">
        <h1>สวัสดี {user.name}</h1>
        <p className="hub-sub">เลือกเกมที่จะเปิดให้นักเรียนเล่น</p>

        <div className="hub-grid">
          {GAMES.map((g) => (
            <button key={g.id} className="hub-card" onClick={() => onPlay(g.id)}>
              <img className="hub-cover" src={g.cover} alt="" draggable={false} />
              <span className="hub-body">
                <span className="hub-title">{g.title}</span>
                <span className="hub-desc">{g.description}</span>
                <span className="hub-meta">
                  <span className="hub-chip">{kindLabel(g)}</span>
                  {g.priceThb !== null && <span className="hub-chip hub-chip-trial">ทดลองเล่น 5 นาที</span>}
                </span>
                <span className="hub-play">เปิดเกม</span>
              </span>
            </button>
          ))}

          <div className="hub-soon">
            <strong>เกมใหม่เร็วๆ นี้</strong>
            <span>เกมที่เพิ่มเข้ามาจะปรากฏในเมนูนี้</span>
          </div>
        </div>
      </main>
    </div>
  </div>
);
