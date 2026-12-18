// Minimal socket.io-compatible server API used by server/*.ts, over plain WebSockets.
// Wire format (JSON text): {e, d, ack?} client->server, {e, d} server->client, {e:"__ack", ack, d} replies.
// Generic type params are kept only so fightRooms.ts typings stay unchanged.

type Handler = (...args: any[]) => void;
export interface Handshake {
  auth: Record<string, any>;
  headers: Record<string, string>;
  address: string;
}

export class Socket<_L = unknown, _E = unknown> {
  data: Record<string, any> = {};
  /** Inbound frames wait on this before dispatch (used for the async admin check). */
  ready: Promise<void> = Promise.resolve();
  closed = false;
  private handlers = new Map<string, Handler[]>();

  constructor(
    readonly id: string,
    readonly handshake: Handshake,
    private readonly ns: Namespace,
    private readonly sendText: (text: string) => void,
  ) {}

  on(event: string, fn: Handler): this {
    const list = this.handlers.get(event) ?? [];
    list.push(fn);
    this.handlers.set(event, list);
    return this;
  }

  emit(event: string, ...args: unknown[]): boolean {
    return this.write({ e: event, d: args });
  }

  join(room: string) {
    this.ns.join(this.id, room);
  }

  leave(room: string) {
    this.ns.leave(this.id, room);
  }

  /** @internal */
  write(frame: object): boolean {
    if (this.closed) return false;
    try {
      this.sendText(JSON.stringify(frame));
      return true;
    } catch {
      return false; // socket already gone; the close handler cleans up
    }
  }

  /** @internal */
  receive(text: string) {
    let frame: { e?: unknown; d?: unknown; ack?: unknown };
    try {
      frame = JSON.parse(text);
    } catch {
      return;
    }
    if (typeof frame?.e !== 'string' || frame.e === '__ping' || frame.e === '__auth') return;
    const event = frame.e;
    const args = Array.isArray(frame.d) ? frame.d : [];
    const ack = typeof frame.ack === 'number' ? frame.ack : null;
    const reply = (...d: unknown[]) => this.write({ e: '__ack', ack, d });
    void this.ready.then(() => this.dispatch(event, ack === null ? args : [...args, reply]));
  }

  /** @internal */
  dispatch(event: string, args: unknown[]) {
    for (const fn of this.handlers.get(event) ?? []) {
      try {
        fn(...args);
      } catch (err) {
        console.error(`[socket] handler for "${event}" failed`, err);
      }
    }
  }

  /** @internal */
  close(reason: string) {
    if (this.closed) return;
    this.closed = true;
    this.dispatch('disconnect', [reason]);
    this.ns.remove(this);
  }
}

export class Namespace<_L = unknown, _E = unknown> {
  private sockets = new Map<string, Socket>();
  private rooms = new Map<string, Set<string>>();
  private connectionHandlers: Array<(socket: Socket) => void> = [];

  on(event: 'connection', fn: (socket: Socket) => void): this {
    if (event === 'connection') this.connectionHandlers.push(fn);
    return this;
  }

  /** @internal */
  open(id: string, handshake: Handshake, sendText: (text: string) => void): Socket {
    const socket = new Socket(id, handshake, this, sendText);
    this.sockets.set(id, socket);
    this.join(id, id); // socket.io puts every socket in a room named after its id
    for (const fn of this.connectionHandlers) fn(socket);
    return socket;
  }

  /** @internal */
  join(id: string, room: string) {
    const set = this.rooms.get(room) ?? new Set<string>();
    set.add(id);
    this.rooms.set(room, set);
  }

  /** @internal */
  leave(id: string, room: string) {
    const set = this.rooms.get(room);
    if (!set) return;
    set.delete(id);
    if (set.size === 0) this.rooms.delete(room);
  }

  /** @internal */
  remove(socket: Socket) {
    this.sockets.delete(socket.id);
    for (const room of [...this.rooms.keys()]) this.leave(socket.id, room);
  }

  /** @internal */
  emitTo(room: string, event: string, args: unknown[]) {
    for (const id of [...(this.rooms.get(room) ?? [])]) {
      this.sockets.get(id)?.emit(event, ...args);
    }
  }
}

export class Server {
  private namespaces = new Map<string, Namespace>();

  of(name: string): Namespace {
    let ns = this.namespaces.get(name);
    if (!ns) {
      ns = new Namespace();
      this.namespaces.set(name, ns);
    }
    return ns;
  }

  on(event: 'connection', fn: (socket: Socket) => void): this {
    this.of('/').on(event, fn);
    return this;
  }

  to(room: string): { emit: (event: string, ...args: unknown[]) => void } {
    return { emit: (event, ...args) => this.of('/').emitTo(room, event, args) };
  }
}
