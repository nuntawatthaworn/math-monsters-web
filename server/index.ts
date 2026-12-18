// Node fallback (Express + Socket.IO). Production runs the Cloudflare Worker in worker/ instead.
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server as SocketIoServer } from 'socket.io';
import type { Server } from '../worker/src/socketShim';
import { registerGameHandlers } from './gameHandlers';

if (fs.existsSync('.env')) process.loadEnvFile('.env');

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
const io = new SocketIoServer(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
}) as unknown as Server; // socket.io implements the subset of the API that server/*.ts uses

registerGameHandlers(io, {
  admin: { url: process.env.SUPABASE_URL, anonKey: process.env.SUPABASE_ANON_KEY },
  tutor: {
    apiKey: process.env.NVIDIA_API_KEY?.trim() || undefined,
    model: process.env.TUTOR_MODEL?.trim() || 'qwen/qwen4-35b-a3b',
  },
});

httpServer.listen(PORT, () => {
  console.log(`[MathMonsters] Server running on http://localhost:${PORT}`);
});
