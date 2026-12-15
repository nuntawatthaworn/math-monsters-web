import React, { useEffect, useRef, useState } from 'react';
import type { AppUser } from '../data/auth';
import { GAMES, type GameDef } from '../games/registry';
import { warmCacheFiles } from '../offline';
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
  const [coreReady, setCoreReady] = useState(loadedThisVisit);
  const [attempt, setAttempt] = useState(0);
  const failedUrls = useRef<{ core: string[]; fight: string[] }>();
  useEffect(() => {
    if (loadedThisVisit) return;
    let alive = true;
    const core = [...new Set(['/assets/game-hub-classroom.webp', ...MUSIC_URLS,
      ...GAMES.filter((game) => game.id !== 'fight-duel').flatMap((game) => game.preload ?? []),
    ])];
    const coreUrls = new Set(core);
    const fight = (GAMES.find((game) => game.id === 'fight-duel')?.preload ?? []).filter((url) => !coreUrls.has(url));
    const pending = failedUrls.current ?? { core, fight };
    const completed = core.length + fight.length - pending.core.length - pending.fight.length;
    const total = core.length + fight.length;
    const report = (done: number) => {
      if (alive) setProg({ p: done / total, ok: null });
    };

    async function download() {
      report(completed);
      const coreFailed = await warmCacheFiles(pending.core, (p) => report(completed + p * pending.core.length));
      if (!alive) return;
      setCoreReady(true);
      if (attempt === 0) void soundManager.preloadAllMusic();
      const fightStart = completed + pending.core.length;
      const fightFailed = await warmCacheFiles(pending.fight, (p) => report(fightStart + p * pending.fight.length), controller.signal);
      if (!alive) return;
      failedUrls.current = { core: coreFailed, fight: fightFailed };
      const failed = coreFailed.length + fightFailed.length;
      loadedThisVisit = failed === 0;
      setProg({ p: (total - failed) / total, ok: loadedThisVisit });
    }

    const controller = new AbortController();
    void download();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [attempt]);
  const pct = prog.ok === true ? 100 : Math.min(99, Math.round(prog.p * 100));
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
                ? '⚠ โหลดข้อมูลออฟไลน์ไม่ครบ โปรดตรวจการเชื่อมต่อ'
                : `กำลังโหลดข้อมูลเกม ${pct}%`}
          </div>
          <div className="hub-offline-bar"><div style={{ width: `${prog.ok === true ? 100 : pct}%` }} /></div>
          {prog.ok === false && <button type="button" className="btn-ghost" onClick={() => setAttempt((count) => count + 1)}>โหลดใหม่</button>}
        </div>

        <div className="hub-grid">
          {GAMES.map((g) => {
            const loading = g.id === 'fight-duel' ? prog.ok === null : !coreReady;
            return (
              <button key={g.id} className="hub-card" disabled={loading} style={loading ? { opacity: 0.5, cursor: 'wait' } : undefined} onClick={() => {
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
            );
          })}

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
