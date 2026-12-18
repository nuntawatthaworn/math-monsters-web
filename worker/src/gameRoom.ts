import { registerGameHandlers } from '../../server/gameHandlers';
import { Server, type Socket } from './socketShim';

export interface Env {
  GAME_ROOM: DurableObjectNamespace;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_TUTOR_MODEL?: string;
}

/**
 * One Durable Object holds every room (same as the single Node process before).
 * Not hibernating: timers (quiz, battle, fight) must keep running.
 */
export class GameRoom {
  private io = new Server();

  constructor(_state: DurableObjectState, env: Env) {
    registerGameHandlers(this.io, {
      admin: { url: env.SUPABASE_URL, anonKey: env.SUPABASE_ANON_KEY },
      tutor: {
        apiKey: env.OPENAI_API_KEY?.trim() || undefined,
        model: env.OPENAI_TUTOR_MODEL?.trim() || 'gpt-5-mini',
      },
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const isFight = url.pathname === '/ws/fight';
    const nsName = isFight ? '/fight' : '/';
    const ns = this.io.of(nsName);

    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });
    // Behind Cloudflare the client IP is cf-connecting-ip; wrangler dev has none, so fall back to loopback.
    const address = headers['cf-connecting-ip'] ?? '127.0.0.1';

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();
    const id = crypto.randomUUID();
    const sendText = (text: string) => server.send(text);

    // /fight has no auth frame, so the socket exists right away. /ws waits for its first __auth frame.
    let socket: Socket | null = isFight
      ? ns.open(id, { auth: {}, headers, address }, sendText)
      : null;

    server.addEventListener('message', (event) => {
      const text = String(event.data);
      if (socket) return socket.receive(text);
      let frame: { e?: unknown; d?: unknown };
      try {
        frame = JSON.parse(text);
      } catch {
        return;
      }
      if (frame?.e !== '__auth') return;
      const token = Array.isArray(frame.d) ? (frame.d[0] ?? null) : null;
      socket = ns.open(id, { auth: { token }, headers, address }, sendText);
    });

    const end = (reason: string) => socket?.close(reason);
    server.addEventListener('close', () => end('transport close'));
    server.addEventListener('error', () => end('transport error'));

    return new Response(null, { status: 101, webSocket: client });
  }
}
