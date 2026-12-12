import React, { useEffect, useState } from 'react';
import type { AppUser } from '../data/auth';
import { GAMES, type GameDef } from '../games/registry';
import { warmCache } from '../offline';
import { MUSIC_URLS, soundManager } from '../engine/soundManager';

const kindLabel = (g: GameDef) =>
  g.kinds.map((k) => (k === 'room' ? 'หลายเครื่อง' : 'หน้าจอเดียว')).join(' / ') +
  (g.players ? ` · ${g.players[0]}-${g.players[1]} คน` : '');

let loadedThisVisit = false; // coming back from a game must not lock the cards again

export const GameHub: React.FC<{
  user: AppUser;
  onPlay: (id: string) => void;
  onSignOut: () => void;
}> = ({ user, onPlay, onSignOut }) => {
  // download every game's files now so the class can go offline once the bar is full
  const [prog, setProg] = useState<{ p: number; ok: boolean | null }>(loadedThisVisit ? { p: 1, ok: true } : { p: 0, ok: null });
  useEffect(() => {
    let alive = true;
    const urls = [...new Set(['/assets/game-hub-classroom.webp', ...MUSIC_URLS, ...GAMES.flatMap((g) => g.preload ?? [])])];
    warmCache(urls, (p) => alive && setProg((s) => ({ ...s, p }))).then(async (ok) => {
      await soundManager.preloadAllMusic(); // hand the mp3s to the player so a game's music starts at once
      loadedThisVisit = ok;
      if (alive) setProg({ p: ok ? 1 : 0, ok });
    });
    return () => {
      alive = false;
    };
  }, []);
  const pct = Math.round(prog.p * 100);
  return (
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

        <div className="hub-offline" role="status">
          <div className="hub-offline-text">
            {prog.ok === true
              ? '✓ โหลดข้อมูลเกม 100% พร้อมเล่นออฟไลน์ ปิดเน็ตได้แล้ว'
              : prog.ok === false
                ? '⚠ โหลดไม่ครบ กรุณาเช็กเน็ตแล้วรีเฟรชหน้านี้ อย่าเพิ่งปิดเน็ต'
                : `กำลังโหลดข้อมูลเกม ${pct}% · รอให้เต็มก่อนเลือกเกม`}
          </div>
          <div className="hub-offline-bar"><div style={{ width: `${prog.ok === true ? 100 : pct}%` }} /></div>
        </div>

        <div className="hub-grid">
        {/* cards are locked only while downloading; a failed download unlocks too, so nobody gets stuck */}
          {GAMES.map((g) => (
            <button key={g.id} className="hub-card" disabled={prog.ok === null} style={prog.ok === null ? { opacity: 0.5, cursor: 'wait' } : undefined} onClick={() => {
              soundManager.unlock();
              onPlay(g.id);
            }}>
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
};
