import React, { useEffect, useState } from 'react';
import { access, type Access } from '../data/access';
import type { GameDef } from './registry';

const TICK_SECONDS = 15;

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; access: Access };

/** Free games (priceThb null) render directly; paid games check access and count trial time. */
export const GatedGame: React.FC<{ game: GameDef; onExit: () => void }> = ({ game, onExit }) => {
  const Game = game.component;
  const paid = game.priceThb !== null;
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    if (!paid) return;
    let cancelled = false;
    access
      .getAccess(game.id)
      .then((a) => !cancelled && setState({ status: 'ready', access: a }))
      .catch((e) => !cancelled && setState({ status: 'error', message: String(e.message ?? e) }));
    return () => {
      cancelled = true;
    };
  }, [game.id, paid]);

  const reason = state.status === 'ready' ? state.access.reason : null;
  useEffect(() => {
    if (reason !== 'trial') return;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return; // count only while the tab is in view
      access
        .tickTrial(game.id, TICK_SECONDS)
        .then((left) =>
          setState((s) =>
            s.status === 'ready'
              ? { status: 'ready', access: { ...s.access, trialSecondsLeft: left, allowed: left > 0, reason: left > 0 ? 'trial' : 'locked' } }
              : s
          )
        )
        .catch(() => {});
    }, TICK_SECONDS * 1000);
    return () => clearInterval(id);
  }, [reason, game.id]);

  if (!paid) return <Game onExit={onExit} />;
  if (state.status === 'loading') return null;
  if (state.status === 'error' || !state.access.allowed) {
    return (
      <div className="container">
        <div className="glass-card" style={{ padding: 28, maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
          <h2>{state.status === 'error' ? 'ตรวจสิทธิ์ไม่สำเร็จ' : 'หมดเวลาทดลองเล่น'}</h2>
          <p>
            {state.status === 'error'
              ? state.message
              : `ปลดล็อก ${game.title} เพื่อเล่นต่อ (ระบบชำระเงินเร็วๆ นี้)`}
          </p>
          <button className="icon-pill" onClick={onExit}>กลับเมนูเกม</button>
        </div>
      </div>
    );
  }
  return <Game onExit={onExit} />;
};
