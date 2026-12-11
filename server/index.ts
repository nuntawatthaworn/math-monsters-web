import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server, type Socket } from 'socket.io';
import type { MathOp } from '../shared/config';
import type { TutorReview } from '../shared/types';
import { RoomManager } from './roomManager';
import { isAdminToken } from './adminAuth';
import { registerFightRooms } from './fightRooms';

const PORT = Number(process.env.PORT) || 3001;
const rawCorsOrigin = process.env.CORS_ORIGIN?.trim();
const corsOrigin: string | string[] = rawCorsOrigin
  ? rawCorsOrigin === '*'
    ? '*'
    : rawCorsOrigin.split(',').map((o) => o.trim()).filter(Boolean)
  : '*';

const app = express();
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'Math Monsters Web Server' });
});

// Serve built frontend when dist/ exists, otherwise respond cleanly on '/' for API-only deployments
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ ok: true, name: 'Math Monsters Web Server', mode: 'api-only' });
  });
}

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
});

const rooms = new RoomManager(io);
registerFightRooms(io);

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

io.on('connection', (socket) => {
  // admin status comes from the client's Supabase token; checked once per connection
  socket.data.isAdmin = false;
  void isAdminToken(socket.handshake.auth?.token).then((isAdmin) => {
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

httpServer.listen(PORT, () => {
  console.log(`[MathMonsters] Server running on http://localhost:${PORT}`);
});
