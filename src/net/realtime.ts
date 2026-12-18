// Client for the Worker's WebSocket server. Mirrors the socket.io-client calls the game uses.
// Wire format and ack rules: docs/spec-cloudflare-server.md §3.

type Handler = (...args: any[]) => void;
type Entry = { fn: Handler; once: boolean };

export interface RealtimeOptions {
  /** Origin of the Worker, e.g. https://api.example.workers.dev. '' = same origin (dev proxy). */
  base: string;
  path: '/ws' | '/ws/fight';
  /** Called before the socket opens; the token goes in the first __auth frame, never in the URL. */
  auth?: (cb: (p: { token: string | null }) => void) => void;
  autoConnect?: boolean;
  reconnection?: boolean;
  reconnectionDelay?: number;
  reconnectionDelayMax?: number;
  timeout?: number;
}

export interface RealtimeSocket {
  readonly connected: boolean;
  connect(): void;
  disconnect(): void;
  emit(event: string, ...args: any[]): void;
  on(event: string, fn: Handler): void;
  once(event: string, fn: Handler): void;
  off(event: string, fn?: Handler): void;
  timeout(ms: number): {
    emit(event: string, ...args: any[]): void;
    emitWithAck(event: string, ...args: any[]): Promise<any>;
  };
}

const HEARTBEAT_MS = 20_000;

function socketUrl(base: string, path: string): string {
  const origin = base
    ? base.replace(/^http/, 'ws')
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
  return origin + path;
}

export function connectRealtime(opts: RealtimeOptions): RealtimeSocket {
  const reconnect = opts.reconnection ?? true;
  const initialDelay = opts.reconnectionDelay ?? 1000;
  const maxDelay = opts.reconnectionDelayMax ?? 3000;
  const handlers = new Map<string, Entry[]>();
  // settle(d) gets the ack args, or null when the timeout ran out
  const acks = new Map<number, (d: any[] | null) => void>();
  let ackSeq = 0;
  let ws: WebSocket | null = null;
  let isConnected = false;
  let wanted = false;
  let delay = initialDelay;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let pingTimer: ReturnType<typeof setInterval> | undefined;

  function fire(event: string, args: any[]) {
    const list = handlers.get(event);
    if (!list) return;
    for (const entry of [...list]) {
      if (!list.includes(entry)) continue;
      if (entry.once) list.splice(list.indexOf(entry), 1);
      entry.fn(...args);
    }
  }

  function add(event: string, fn: Handler, once: boolean) {
    const list = handlers.get(event) ?? [];
    list.push({ fn, once });
    handlers.set(event, list);
  }

  function off(event: string, fn?: Handler) {
    const list = handlers.get(event);
    if (!list) return;
    for (let i = list.length - 1; i >= 0; i--) {
      if (!fn || list[i].fn === fn) list.splice(i, 1);
    }
  }

  function send(frame: object) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(frame));
  }

  function emitFrame(event: string, args: any[], settle: ((d: any[] | null) => void) | null, timeoutMs?: number) {
    const frame: { e: string; d: any[]; ack?: number } = { e: event, d: args };
    if (settle) {
      const id = ++ackSeq;
      frame.ack = id;
      let timer: ReturnType<typeof setTimeout> | undefined;
      acks.set(id, (d) => {
        clearTimeout(timer);
        acks.delete(id);
        settle(d);
      });
      if (timeoutMs !== undefined) {
        timer = setTimeout(() => {
          acks.delete(id);
          settle(null);
        }, timeoutMs);
      }
    }
    send(frame);
  }

  function open() {
    const sock = new WebSocket(socketUrl(opts.base, opts.path));
    ws = sock;
    let opened = false;
    const connectTimer = setTimeout(() => {
      if (!opened) sock.close();
    }, opts.timeout ?? 20_000);

    sock.onopen = () => {
      clearTimeout(connectTimer);
      opened = true;
      const ready = (token: string | null) => {
        if (ws !== sock) return;
        send({ e: '__auth', d: [token] });
        isConnected = true;
        delay = initialDelay;
        pingTimer = setInterval(() => send({ e: '__ping', d: [] }), HEARTBEAT_MS);
        fire('connect', []);
      };
      if (opts.auth) opts.auth(({ token }) => ready(token));
      else ready(null);
    };

    sock.onmessage = (event) => {
      let msg: { e?: unknown; d?: unknown; ack?: unknown };
      try {
        msg = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (typeof msg?.e !== 'string') return;
      const args = Array.isArray(msg.d) ? msg.d : [];
      if (msg.e === '__ack') acks.get(msg.ack as number)?.(args);
      else fire(msg.e, args);
    };

    sock.onclose = () => {
      clearTimeout(connectTimer);
      clearInterval(pingTimer);
      if (ws === sock) ws = null;
      const wasConnected = isConnected;
      isConnected = false;
      if (wasConnected) fire('disconnect', ['transport close']);
      else if (wanted && !opened) fire('connect_error', [new Error('connect failed')]);
      if (wanted && reconnect) {
        retryTimer = setTimeout(open, delay);
        delay = Math.min(delay * 2, maxDelay);
      }
    };
  }

  function connect() {
    if (ws) return;
    wanted = true;
    clearTimeout(retryTimer);
    open();
  }

  function disconnect() {
    wanted = false;
    clearTimeout(retryTimer);
    const sock = ws;
    ws = null;
    if (isConnected) {
      isConnected = false;
      clearInterval(pingTimer);
      fire('disconnect', ['io client disconnect']);
    }
    sock?.close();
  }

  const api: RealtimeSocket = {
    get connected() {
      return isConnected;
    },
    connect,
    disconnect,
    emit(event, ...args) {
      const cb = typeof args[args.length - 1] === 'function' ? args.pop() : undefined;
      emitFrame(event, args, cb ? (d) => cb(...(d ?? [])) : null);
    },
    on: (event, fn) => add(event, fn, false),
    once: (event, fn) => add(event, fn, true),
    off,
    timeout(ms) {
      return {
        emit(event, ...args) {
          const cb = typeof args[args.length - 1] === 'function' ? args.pop() : undefined;
          emitFrame(event, args, cb ? (d) => (d ? cb(null, ...d) : cb(new Error('timeout'))) : null, ms);
        },
        emitWithAck(event, ...args) {
          return new Promise((resolve, reject) => {
            emitFrame(event, args, (d) => (d ? resolve(d[0]) : reject(new Error('timeout'))), ms);
          });
        },
      };
    },
  };

  if (opts.autoConnect !== false) connect();
  return api;
}
