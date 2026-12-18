import type { Env } from './gameRoom';

export { GameRoom } from './gameRoom';

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, name: 'Math Monsters Web Server' }), { headers: JSON_HEADERS });
    }

    if ((pathname === '/ws' || pathname === '/ws/fight') && request.headers.get('Upgrade') === 'websocket') {
      return env.GAME_ROOM.get(env.GAME_ROOM.idFromName('global')).fetch(request);
    }

    return new Response('Not found', { status: 404, headers: { 'Access-Control-Allow-Origin': '*' } });
  },
};
