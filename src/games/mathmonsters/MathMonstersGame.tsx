import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import type { MathOp } from '../../../shared/config';
import type { AnswerResult, QuestionPublic, RoomSnapshot, TutorReview } from '../../../shared/types';
import { soundManager } from '../../engine/soundManager';
import { HomeScreen, type PendingRoomAction, type ServerStatus } from '../../screens/HomeScreen';
import { LobbyScreen } from '../../screens/LobbyScreen';
import { QuizScreen } from '../../screens/QuizScreen';
import { BattleScreen } from '../../screens/BattleScreen';
import { ResultsScreen } from '../../screens/ResultsScreen';
import { FullscreenButton } from '../../components/FullscreenButton';
import { ServerWaitPopup } from '../../components/ServerWaitPopup';
import { useMusic } from '../../engine/useMusic';
import { LocalDuel } from './LocalDuel';
import { useIsAdmin } from '../../data/adminContext';
import { auth } from '../../data/auth';

const DEFAULT_REMOTE_SERVER = 'https://math-monsters-web.onrender.com';

function resolveServerUrl(isLocal: boolean): string {
  const explicit = (import.meta.env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  if (isLocal) return '';
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')) {
    return '';
  }
  return DEFAULT_REMOTE_SERVER;
}

export const MathMonstersGame: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const socketRef = useRef<Socket | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string>('');
  const [question, setQuestion] = useState<QuestionPublic | null>(null);
  const [lastResult, setLastResult] = useState<AnswerResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => soundManager.isMuted());
  const [serverStatus, setServerStatus] = useState<ServerStatus>('connecting');
  const [wakingSeconds, setWakingSeconds] = useState<number>(0);
  const [pendingAction, setPendingAction] = useState<PendingRoomAction | null>(null);
  const pendingActionRef = useRef<PendingRoomAction | null>(null);
  const [localDuel, setLocalDuel] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    pendingActionRef.current = pendingAction;
  }, [pendingAction]);

  const initialRoomCode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? ''
      : '';

  const isAdmin = useIsAdmin();
  const isLocalEnv =
    typeof window !== 'undefined' &&
    (() => {
      const h = window.location.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      return (
        h === 'localhost' ||
        h === '::1' ||
        h.startsWith('127.') ||
        h.startsWith('192.168.') ||
        h.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
        h.endsWith('.local')
      );
    })();

  useEffect(() => {
    const unlockAudio = (event: Event) => {
      if (event.isTrusted) soundManager.unlock();
    };
    window.addEventListener('click', unlockAudio, true);
    window.addEventListener('keydown', unlockAudio, true);
    return () => {
      window.removeEventListener('click', unlockAudio, true);
      window.removeEventListener('keydown', unlockAudio, true);
    };
  }, []);

  const emitCreateRoom = useCallback((socket: Socket, name: string, isSolo: boolean) => {
    socket.emit(
      'room:create',
      { name, isSolo },
      (res: { ok: boolean; room?: RoomSnapshot; playerId?: string; error?: string }) => {
        setPendingAction(null);
        if (res?.ok && res.room && res.playerId) {
          setRoom(res.room);
          setMyPlayerId(res.playerId);
        } else {
          setErrorMessage(res?.error || 'ไม่สามารถสร้างห้องได้');
        }
      }
    );
  }, []);

  const emitJoinRoom = useCallback((socket: Socket, code: string, name: string) => {
    socket.emit(
      'room:join',
      { code, name },
      (res: { ok: boolean; room?: RoomSnapshot; playerId?: string; error?: string }) => {
        setPendingAction(null);
        if (res?.ok && res.room && res.playerId) {
          setRoom(res.room);
          setMyPlayerId(res.playerId);
        } else {
          setErrorMessage(res?.error || 'ไม่สามารถเข้าห้องได้');
        }
      }
    );
  }, []);

  useEffect(() => {
    const serverUrl = resolveServerUrl(isLocalEnv);
    const healthEndpoint = serverUrl ? `${serverUrl}/api/health` : '/api/health';
    fetch(healthEndpoint, { cache: 'no-store' }).catch(() => {});

    let wakeTimer: ReturnType<typeof setTimeout> | null = null;
    let tickInterval: ReturnType<typeof setInterval> | null = null;
    const startedAt = Date.now();

    const startWakeTracking = () => {
      if (wakeTimer || tickInterval) return;
      wakeTimer = setTimeout(() => {
        setServerStatus((prev) => (prev === 'online' ? 'online' : 'waking'));
        setWakingSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)));
        tickInterval = setInterval(() => {
          setWakingSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)));
        }, 1000);
      }, 1200);
    };

    const clearWakeTracking = () => {
      if (wakeTimer) {
        clearTimeout(wakeTimer);
        wakeTimer = null;
      }
      if (tickInterval) {
        clearInterval(tickInterval);
        tickInterval = null;
      }
    };

    startWakeTracking();

    const socket = io(serverUrl || '/', {
      // the server checks this token to know whether the signed-in user is an admin
      auth: (cb) => {
        auth.getAccessToken().then((token) => cb({ token }), () => cb({ token: null }));
      },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 3000,
      timeout: 20000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      clearWakeTracking();
      setServerStatus('online');
      setWakingSeconds(0);

      const queued = pendingActionRef.current;
      if (queued) {
        if (queued.type === 'create') {
          emitCreateRoom(socket, queued.name, queued.isSolo);
        } else {
          emitJoinRoom(socket, queued.code, queued.name);
        }
      }
    });

    socket.on('disconnect', () => {
      setServerStatus('waking');
    });

    socket.on('connect_error', () => {
      fetch(healthEndpoint, { cache: 'no-store' }).catch(() => {});
    });

    socket.on('room:update', (snapshot: RoomSnapshot) => {
      setRoom(snapshot);
      if (snapshot.phase !== 'quiz') {
        setQuestion(null);
        setLastResult(null);
      }
    });

    socket.on('quiz:question', (q: QuestionPublic) => {
      setQuestion(q);
      setLastResult(null);
    });

    socket.on('quiz:result', (res: AnswerResult) => {
      setLastResult(res);
    });

    return () => {
      clearWakeTracking();
      socket.disconnect();
    };
  }, [emitCreateRoom, emitJoinRoom, isLocalEnv]);

  const handleCreateRoom = useCallback(
    (name: string, isSolo: boolean) => {
      setErrorMessage(null);
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        setPendingAction({ type: 'create', name, isSolo });
        setServerStatus('waking');
        return;
      }
      emitCreateRoom(socket, name, isSolo);
    },
    [emitCreateRoom]
  );

  const handleJoinRoom = useCallback(
    (code: string, name: string) => {
      setErrorMessage(null);
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        setPendingAction({ type: 'join', code, name });
        setServerStatus('waking');
        return;
      }
      emitJoinRoom(socket, code, name);
    },
    [emitJoinRoom]
  );

  const handleCancelPending = useCallback(() => {
    setPendingAction(null);
  }, []);

  const handleLeave = useCallback(() => {
    socketRef.current?.emit('room:leave');
    setRoom(null);
    setQuestion(null);
    setLastResult(null);
  }, []);

  const handleSelectMonster = useCallback((monsterId: string) => {
    socketRef.current?.emit('lobby:selectMonster', monsterId);
  }, []);

  const handleSetDuration = useCallback((minutes: number) => {
    socketRef.current?.emit('lobby:setDuration', minutes);
  }, []);

  const handleToggleOp = useCallback((op: MathOp) => {
    socketRef.current?.emit('lobby:toggleOp', op);
  }, []);

  const handleStartGame = useCallback(() => {
    socketRef.current?.emit('game:start');
  }, []);

  const handleSubmitAnswer = useCallback((questionId: string, selectedIndex: number) => {
    socketRef.current?.emit('quiz:submit', { questionId, selectedIndex });
  }, []);

  const handleEndQuizEarly = useCallback(() => {
    socketRef.current?.emit('quiz:endEarly');
  }, []);

  const handleDebugAddScore = useCallback(() => {
    socketRef.current?.emit('quiz:debugAddScore', 10);
  }, []);

  const handleReturnLobby = useCallback(() => {
    socketRef.current?.emit('game:returnLobby');
  }, []);

  const handleTutorReview = useCallback(async (): Promise<TutorReview | null> => {
    const socket = socketRef.current;
    if (!socket?.connected) return null;
    return socket.timeout(12000).emitWithAck('tutor:review');
  }, []);

  const toggleMute = () => {
    const next = soundManager.toggleMute();
    setMuted(next);
  };

  // หน้าเลือกห้อง/เลือกตัวใช้เพลงหนึ่ง ตอนแข่ง (ตอบโจทย์และประลอง) อีกเพลง; ดวลเครื่องเดียวคุมเองใน LocalDuel
  const phase = room?.phase;
  useMusic(localDuel || phase === 'results' ? null : phase === 'quiz' || phase === 'battle' ? 'battle' : 'monster-select');

  if (localDuel) return <LocalDuel onBack={() => setLocalDuel(false)} onExit={onExit} />;

  return (
    <div className="app-shell" ref={shellRef}>
      <ServerWaitPopup show={serverStatus === 'waking' && !room} />
      <div className="top-utility-bar">
        <nav className="game-nav" aria-label="เมนูเกม">
          {room && (
            <button type="button" className="icon-pill" onClick={handleLeave}>
              <ArrowLeft size={16} aria-hidden="true" />
              กลับ
            </button>
          )}
          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              handleLeave();
              onExit();
            }}
          >
            เมนู
          </button>
        </nav>
        <div className="top-utility-actions">
          <button className="icon-pill" onClick={toggleMute} aria-label="ปิดเสียงเกม" aria-pressed={muted}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          </button>
          <FullscreenButton targetRef={shellRef} className="icon-pill" withIcon />
        </div>
      </div>

      {!room && (
        <HomeScreen
          initialRoomCode={initialRoomCode}
          errorMessage={errorMessage}
          serverStatus={serverStatus}
          wakingSeconds={wakingSeconds}
          pendingAction={pendingAction}
          onCancelPending={handleCancelPending}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLocalDuel={() => setLocalDuel(true)}
        />
      )}

      {room?.phase === 'lobby' && (
        <LobbyScreen
          room={room}
          myPlayerId={myPlayerId}
          onSelectMonster={handleSelectMonster}
          onSetDuration={handleSetDuration}
          onToggleOp={handleToggleOp}
          onStartGame={handleStartGame}
          onLeave={handleLeave}
        />
      )}

      {room?.phase === 'quiz' && (
        <QuizScreen
          room={room}
          myPlayerId={myPlayerId}
          question={question}
          lastResult={lastResult}
          onSubmitAnswer={handleSubmitAnswer}
          onEndQuizEarly={handleEndQuizEarly}
          onDebugAddScore={isLocalEnv || isAdmin ? handleDebugAddScore : undefined}
        />
      )}

      {room?.phase === 'battle' && <BattleScreen room={room} />}

      {room?.phase === 'results' && (
        <ResultsScreen
          room={room}
          myPlayerId={myPlayerId}
          onReturnLobby={handleReturnLobby}
          onTutorReview={handleTutorReview}
        />
      )}
    </div>
  );
};
