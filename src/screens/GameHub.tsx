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
  <div className="container">
    <div className="top-utility-bar">
      <span className="icon-pill">{user.name}</span>
      <button className="icon-pill" onClick={onSignOut}>ออกจากระบบ</button>
    </div>
    <h1>เลือกเกม</h1>
    <div className="game-hub-grid">
      {GAMES.map((g) => (
        <button key={g.id} className="glass-card game-hub-card" onClick={() => onPlay(g.id)}>
          <h2>{g.title}</h2>
          <p>{g.description}</p>
          <small>{kindLabel(g)}{g.priceThb !== null && ' · ทดลองเล่น 5 นาที'}</small>
        </button>
      ))}
    </div>
  </div>
);
