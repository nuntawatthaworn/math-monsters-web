import type { MathOp } from '../shared/config';
import type { TutorReview } from '../shared/types';
import type { Server, Socket } from '../worker/src/socketShim';
import { isAdminToken, type AdminAuthConfig } from './adminAuth';
import type { TutorConfig } from './mathTutor';
import { registerFightRooms } from './fightRooms';
import { RoomManager } from './roomManager';

export interface GameServerConfig {
  admin: AdminAuthConfig;
  tutor: TutorConfig;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^::ffff:/, '');
  return (
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === 'localhost' ||
    clean.startsWith('127.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)
  );
}

function isLocalSocket(socket: Socket): boolean {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (forwarded) {
    const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
    if (!isPrivateOrLoopbackIp(first)) return false;
  }
  const addr = socket.handshake.address || '';
  if (!isPrivateOrLoopbackIp(addr)) return false;

  const rawHost = (
    socket.handshake.headers.origin ||
    socket.handshake.headers.host ||
    ''
  ).toLowerCase();
  if (!rawHost) return true;

  try {
    const hostname = rawHost.includes('://')
      ? new URL(rawHost).hostname
      : rawHost.replace(/:\d+$/, '');
    const bare = hostname.replace(/^\[|\]$/g, '');
    return isPrivateOrLoopbackIp(bare) || bare.endsWith('.local');
  } catch {
    return (
      rawHost.includes('localhost') ||
      rawHost.includes('127.0.0.1') ||
      rawHost.includes('[::1]')
    );
  }
}

/** Wires the quiz rooms and fight rooms onto a server. Shared by the Node server and the Worker. */
export function registerGameHandlers(io: Server, cfg: GameServerConfig) {
  const rooms = new RoomManager(io, cfg.tutor);
  registerFightRooms(io);

  io.on('connection', (socket) => {
    // admin status comes from the client's Supabase token; inbound frames wait for this check
    socket.data.isAdmin = false;
    socket.ready = isAdminToken(socket.handshake.auth?.token, cfg.admin).then((isAdmin) => {
      socket.data.isAdmin = isAdmin;
    });

    socket.on(
      'room:create',
      (payload: { name: string; isSolo: boolean }, cb?: (res: unknown) => void) => {
        const res = rooms.createRoom(socket, payload?.name ?? '', Boolean(payload?.isSolo));
        cb?.(res);
      }
    );

    socket.on(
      'room:join',
      (payload: { code: string; name: string }, cb?: (res: unknown) => void) => {
        const res = rooms.joinRoom(socket, payload?.code ?? '', payload?.name ?? '');
        cb?.(res);
      }
    );

    socket.on('room:leave', () => {
      rooms.leaveRoom(socket);
    });

    socket.on('lobby:selectMonster', (monsterId: string) => {
      rooms.selectMonster(socket, monsterId);
    });

    socket.on('lobby:setDuration', (minutes: number) => {
      rooms.setDuration(socket, minutes);
    });

    socket.on('lobby:toggleOp', (op: MathOp) => {
      rooms.toggleOp(socket, op);
    });

    socket.on('game:start', () => {
      rooms.startGame(socket);
    });

    socket.on('quiz:submit', (payload: { questionId: string; selectedIndex: number }) => {
      if (!payload) return;
      rooms.submitAnswer(socket, payload.questionId, payload.selectedIndex);
    });

    socket.on('quiz:endEarly', () => {
      rooms.endQuizEarly(socket);
    });

    socket.on('tutor:review', async (reply: (review: TutorReview | null) => void) => {
      if (typeof reply !== 'function') return;
      reply(await rooms.getTutorReview(socket));
    });

    socket.on('quiz:debugAddScore', (amount?: number) => {
      if (!isLocalSocket(socket) && !socket.data.isAdmin) return;
      rooms.debugAddScore(socket, amount);
    });

    socket.on('game:returnLobby', () => {
      rooms.returnToLobby(socket);
    });

    socket.on('disconnect', () => {
      rooms.leaveRoom(socket);
    });
  });
}
