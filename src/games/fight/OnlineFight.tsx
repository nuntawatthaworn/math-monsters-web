import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMusic } from '../../engine/useMusic';
import { io, type Socket } from 'socket.io-client';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from '../../components/FullscreenButton';
import { ServerWaitPopup } from '../../components/ServerWaitPopup';
import { soundManager } from '../../engine/soundManager';
import { DEFAULT_FIGHT_SETTINGS, FIGHTERS, FIGHTER_IDS, FIGHT_TITLE } from './fightConfig';
import { FighterPortrait, SIDE_NAME, vars } from './FightDisplay';
import { FIGHT_CODE, FIGHT_NAMESPACE, FIGHT_SIDES, type FightClientEvents, type FightRoom, type FightRoomReply, type FightServerEvents } from './fightOnlineProtocol';
import { OnlineFightBattle } from './OnlineFightBattle';
import { FightSettingsControls, FightSetupOptions, type FightSettingsDraft } from './FightSettingsControls';

export type OnlineFightSocket = Socket<FightServerEvents, FightClientEvents>;

const DEFAULT_REMOTE_SERVER = 'https://math-monsters-web.onrender.com';
const REQUEST_TIMEOUT_MS = 12_000;
const CONNECTION_ERROR = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง';
const ERRORS: Record<Extract<FightRoomReply, { ok: false }>['error'], string> = {
  'bad-code': 'กรอกรหัสห้องเป็นตัวเลข 5 หลัก',
  missing: 'ไม่พบห้อง ตรวจสอบรหัสแล้วลองอีกครั้ง',
  full: 'ห้องนี้เต็มแล้ว',
  busy: 'เปิดห้องไม่ได้ในขณะนี้ ลองอีกครั้ง',
};
const localTime = () => performance.timeOrigin + performance.now();

function serverUrl() {
  const explicit = (import.meta.env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  const host = window.location.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const local = host === 'localhost' || host === '::1' || host.endsWith('.local')
    || /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  return import.meta.env.DEV || local || host.endsWith('.onrender.com') ? '' : DEFAULT_REMOTE_SERVER;
}

export function OnlineFight({ onLocal, onExit }: { onLocal: () => void; onExit: () => void }) {
  const socketRef = useRef<OnlineFightSocket | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const clockOffset = useRef(0);
  const [room, setRoom] = useState<FightRoom | null>(null);
  const [settings, setSettings] = useState<FightSettingsDraft>(DEFAULT_FIGHT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [muted, setMuted] = useState(() => soundManager.isMuted());
  const [showServerWait, setShowServerWait] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const healthUrl = `${serverUrl()}/api/health`;
    const showTimer = window.setTimeout(() => setShowServerWait(true), 1_200);
    let retryTimer: number | undefined;

    async function pollHealth() {
      try {
        const response = await fetch(healthUrl, { cache: 'no-store', signal });
        if (signal.aborted) return;
        if (response.ok) {
          window.clearTimeout(showTimer);
          setShowServerWait(false);
          return;
        }
      } catch {
        // A failed health check is retried while the lobby is mounted.
      }
      if (!signal.aborted) retryTimer = window.setTimeout(pollHealth, 2_000);
    }

    void pollHealth();
    return () => {
      controller.abort();
      window.clearTimeout(showTimer);
      window.clearTimeout(retryTimer);
    };
  }, []);

  useEffect(() => () => {
    const socket = socketRef.current;
    socketRef.current = null;
    socket?.disconnect();
  }, []);

  function returnToMenu(socket: OnlineFightSocket, message = '') {
    if (socketRef.current !== socket) return;
    socketRef.current = null;
    socket.disconnect();
    setRoom(null);
    setBusy(false);
    setNotice(message);
  }

  function enterRoom(joinCode?: string) {
    if (socketRef.current) return;
    if (joinCode !== undefined && !FIGHT_CODE.test(joinCode)) {
      setNotice(ERRORS['bad-code']);
      return;
    }
    soundManager.unlock();
    setNotice('');
    setBusy(true);
    setSettings(DEFAULT_FIGHT_SETTINGS);
    const socket: OnlineFightSocket = io(serverUrl() + FIGHT_NAMESPACE, {
      autoConnect: false, reconnection: false, timeout: REQUEST_TIMEOUT_MS, transports: ['polling', 'websocket'],
    });
    socketRef.current = socket;
    socket.on('connect_error', () => returnToMenu(socket, CONNECTION_ERROR));
    socket.on('disconnect', () => returnToMenu(socket, 'การเชื่อมต่อหลุด กลับมาที่เมนูแล้ว'));
    socket.on('fight:closed', (reason) => {
      returnToMenu(socket, reason === 'opponent-left' ? 'อีกฝ่ายออกจากห้องหรือการเชื่อมต่อหลุด' : 'รอโหลดภาพเกินเวลา ลองเข้าห้องใหม่');
    });
    socket.on('fight:state', setRoom);
    socket.once('connect', () => {
      const sent = localTime();
      const joined = (error: Error | null, reply?: FightRoomReply) => {
        if (socketRef.current !== socket) return;
        if (error || !reply) return returnToMenu(socket, CONNECTION_ERROR);
        if (!reply.ok) return returnToMenu(socket, ERRORS[reply.error]);
        clockOffset.current = reply.serverNow - (sent + localTime()) / 2;
        setBusy(false);
      };
      if (joinCode === undefined) socket.timeout(REQUEST_TIMEOUT_MS).emit('fight:create', joined);
      else socket.timeout(REQUEST_TIMEOUT_MS).emit('fight:join', joinCode, joined);
    });
    socket.connect();
  }

  const socket = room && socketRef.current;
  useMusic(room?.round ? null : 'select');
  useEffect(() => {
    if (!socket) return;
    function syncClock() {
      const sent = localTime();
      socket?.timeout(REQUEST_TIMEOUT_MS).emit('fight:clock', (error, time) => {
        if (error || socketRef.current !== socket) return;
        clockOffset.current = time - (sent + localTime()) / 2;
      });
    }
    const interval = window.setInterval(syncClock, 15_000);
    return () => window.clearInterval(interval);
  }, [socket]);

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enterRoom(code.trim());
  }

  function leave() {
    const active = socketRef.current;
    if (!active) return onExit();
    if (active.connected && room) active.emit('fight:leave');
    returnToMenu(active);
  }

  const header = (
    <div className="fight-top">
      <button type="button" className="icon-pill" onClick={leave}>
        <ArrowLeft size={16} aria-hidden="true" />{room ? 'ออกจากห้อง' : busy ? 'ยกเลิก' : 'เมนู'}
      </button>
      <div className="fight-top-actions">
        <button type="button" className="icon-pill" onClick={() => setMuted(soundManager.toggleMute())} aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'} aria-pressed={muted}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <FullscreenButton targetRef={shellRef} className="icon-pill" withIcon />
      </div>
    </div>
  );

  if (!room || !socket) {
    return (
      <main className="fight-game fight-online" ref={shellRef}>
        <ServerWaitPopup show={!room && showServerWait} />
        {header}
        <section className="fight-online-menu">
          <h1 className="fight-title">{FIGHT_TITLE}</h1>
          <div className="fight-actions">
            <button type="button" className="btn-ghost" disabled={busy} onClick={onLocal}>เล่นเครื่องเดียว</button>
            <button type="button" className="fight-start" disabled={busy} onClick={() => enterRoom()}>สร้างห้อง</button>
          </div>
          <form className="fight-join" onSubmit={join}>
            <label htmlFor="fight-room-code">รหัสห้อง 5 หลัก</label>
            <input id="fight-room-code" inputMode="numeric" autoComplete="off" maxLength={5} value={code} onChange={(event) => setCode(event.target.value)} disabled={busy} />
            <button type="submit" className="btn-ghost" disabled={busy}>เข้าห้อง</button>
          </form>
          <p className="fight-notice" role="status">{busy ? 'กำลังเชื่อมต่อ…' : notice}</p>
        </section>
      </main>
    );
  }

  if (room.round) {
    return (
      <main className="fight-game fight-online" ref={shellRef}>
        {header}
        <OnlineFightBattle key={room.round.id} round={room.round} side={room.side} socket={socket}
          serverNow={() => localTime() + clockOffset.current} onLeave={leave} />
      </main>
    );
  }

  const me = room.players[room.side];
  const opponent = room.players[room.side === 0 ? 1 : 0];
  const isHost = room.side === 0;
  const invalidSettings = isHost && (settings.maxHp === null || settings.minutes === null);
  return (
    <main className="fight-game fight-online fight-online-lobby" ref={shellRef}>
      {header}
      <h1 className="fight-title">{FIGHT_TITLE}</h1>
      <div className="fight-room-code">
        <span>รหัสห้อง</span>
        <strong>{room.code}</strong>
        {!opponent && <span>ส่งรหัสให้เพื่อนเพื่อเข้าห้อง</span>}
      </div>
      <section className="fight-setup" aria-label="เลือกตัวละคร">
        <div className="fight-slots">
          {FIGHT_SIDES.map((side) => {
            const player = room.players[side];
            const fighter = player?.fighter && FIGHTERS[player.fighter];
            return (
              <div key={side} className="fight-slot" style={vars(fighter ? fighter.color : '#4a3a70')}>
                <span>{SIDE_NAME[side]}{side === room.side ? ' (คุณ)' : ''}</span>
                <strong>{fighter ? fighter.name : player ? 'ยังไม่เลือก' : 'รอเข้าห้อง'}</strong>
                {player && <span>{player.ready ? 'พร้อม' : 'ยังไม่พร้อม'}</span>}
              </div>
            );
          })}
        </div>
        <FightSetupOptions ops={room.ops} onToggleOp={isHost ? (op) => socket.emit('fight:op', op) : undefined}>
          {isHost ? (
            <FightSettingsControls values={settings} disabled={me?.ready} onChange={(key, value) => {
              setSettings((prev) => ({ ...prev, [key]: value }));
              if (value !== null) socket.emit('fight:setting', key, value);
            }} />
          ) : (
            <div className="fight-settings" role="group" aria-label="ตั้งค่าการต่อสู้">
              <div className="fight-setting">
                <span>เลือดเริ่มต้น (HP)</span>
                <span className="fight-setting-value">{room.settings.maxHp}</span>
              </div>
              <div className="fight-setting">
                <span>เวลาสู้ (นาที)</span>
                <span className="fight-setting-value">{room.settings.minutes}</span>
              </div>
            </div>
          )}
        </FightSetupOptions>
        <div className="fight-actions">
          <button type="button" className={me?.ready ? 'btn-ghost' : 'fight-start'} disabled={!me?.fighter || invalidSettings}
            onClick={() => socket.emit('fight:ready', !me?.ready)}>
            {me?.ready ? 'ยกเลิกพร้อม' : 'พร้อม'}
          </button>
        </div>
        <div className="fight-select-grid" role="region" aria-label="รายชื่อตัวละคร" tabIndex={0}>
          {FIGHTER_IDS.map((id) => (
            <button type="button" key={id} className="fight-card" style={vars(FIGHTERS[id].color)} aria-pressed={me?.fighter === id}
              disabled={me?.ready || opponent?.fighter === id} onClick={() => socket.emit('fight:pick', id)}>
              <FighterPortrait id={id} />
              <strong>{FIGHTERS[id].name}</strong>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
