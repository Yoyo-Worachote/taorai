/** Connects sockets to rooms: sessions, broadcasting, persistence, timers and question generation. */
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { WebSocket } from 'ws';
import type { RoundQuestion, ServerMessage, Settings } from '../shared/types.ts';
import type { QuestionWriter } from './ai.ts';
import { drawFromBank } from './bank.ts';
import type { Db } from './db.ts';
import { Bucket, Limiter } from './limits.ts';
import { GameError, act, addPlayer, beginGenerate, createRoom, getPlayer, houseQuestion, isCurrentJob, reviveRoom, setConnected, tick, viewFor, type Room } from './room.ts';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 5;
export const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');
const sameHash = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export interface HubOptions {
  db: Db;
  writer: QuestionWriter | null;
  now?: () => number;
  maxRooms?: number;
  /** Delete a room once nobody has been connected for this long. */
  emptyRoomMs?: number;
  /** Delete a room after this long without any action, even if tabs are still open. */
  idleRoomMs?: number;
  aiDailyLimit?: number;
}
interface Session { room: Room; playerId: string }

export class Hub {
  rooms = new Map<string, Room>();
  private sessions = new Map<WebSocket, Session>();
  private dirty = new Set<string>();
  private opt: Required<HubOptions>;
  private createLimit = new Limiter(10, 1 / 30);
  private joinLimit = new Limiter(40, 1 / 3);
  private buckets = new WeakMap<WebSocket, Bucket>();
  private timers: NodeJS.Timeout[] = [];
  private aiDay = '';
  private aiCount = 0;

  constructor(options: HubOptions) {
    this.opt = { now: Date.now, maxRooms: 500, emptyRoomMs: 2 * 3600_000, idleRoomMs: 12 * 3600_000, aiDailyLimit: 300, ...options };
    const now = this.opt.now();
    for (const room of this.opt.db.loadRooms()) this.rooms.set(room.code, reviveRoom(room, now));
    this.timers.push(setInterval(() => this.tickAll(), 1000), setInterval(() => this.flush(), 2000));
  }

  // -- incoming ---------------------------------------------------------------

  handle(ws: WebSocket, ip: string, raw: string): void {
    const now = this.opt.now();
    let bucket = this.buckets.get(ws);
    if (!bucket) this.buckets.set(ws, (bucket = new Bucket(40, 15, now)));
    let id = 0;
    try {
      const msg: unknown = JSON.parse(raw);
      if (!msg || typeof msg !== 'object') throw new GameError('BAD_REQUEST');
      const m = msg as Record<string, unknown>;
      if (typeof m.id !== 'number' || typeof m.type !== 'string') throw new GameError('BAD_REQUEST');
      id = m.id;
      if (!bucket.take(now)) throw new GameError('TOO_FAST');
      const data = this.dispatch(ws, ip, m.type, m.payload, now);
      this.send(ws, { type: 'reply', id, ok: true, data });
    } catch (e) {
      if (!(e instanceof GameError) && !(e instanceof SyntaxError)) console.error('request failed:', e);
      this.send(ws, { type: 'reply', id, ok: false, error: e instanceof GameError ? e.code : 'BAD_REQUEST' });
    }
  }

  private dispatch(ws: WebSocket, ip: string, type: string, payload: unknown, now: number): unknown {
    const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    switch (type) {
      case 'ping': return { now };
      case 'create': {
        if (!this.createLimit.take(ip, now)) throw new GameError('TOO_FAST');
        if (this.rooms.size >= this.opt.maxRooms) throw new GameError('SERVER_FULL');
        const { id, token, tokenHash } = newIdentity();
        const room = createRoom(this.newCode(), { id, name: p.name as string, tokenHash }, p.settings, now);
        this.rooms.set(room.code, room);
        this.attach(ws, room, id, now);
        return { code: room.code, playerId: id, token };
      }
      case 'join': {
        if (!this.joinLimit.take(ip, now)) throw new GameError('TOO_FAST');
        const room = this.find(p.code);
        const { id, token, tokenHash } = newIdentity();
        addPlayer(room, { id, name: p.name as string, tokenHash }, now);
        room.lastActivity = now;
        this.attach(ws, room, id, now);
        return { code: room.code, playerId: id, token };
      }
      case 'resume': {
        if (!this.joinLimit.take(ip, now)) throw new GameError('TOO_FAST');
        const room = this.find(p.code);
        const player = getPlayer(room, String(p.playerId));
        if (!player || typeof p.token !== 'string' || !sameHash(player.tokenHash, sha256(p.token))) throw new GameError('SESSION_INVALID');
        this.attach(ws, room, player.id, now);
        return { code: room.code, playerId: player.id };
      }
    }
    const s = this.sessions.get(ws);
    if (!s || !this.rooms.has(s.room.code)) throw new GameError('NOT_IN_ROOM');
    const { room, playerId } = s;
    if (type === 'generate') this.generate(room, playerId, payload, now);
    else if (type === 'houseQuestion') houseQuestion(room, playerId, () => this.draw(room, room.settings.category, room.settings.difficulty), now);
    else act(room, playerId, type, payload, now);
    if (type === 'leave') this.sessions.delete(ws);
    if (type === 'leave' || type === 'kick') this.dropRemoved(room);
    this.changed(room);
    return undefined;
  }

  disconnect(ws: WebSocket): void {
    const s = this.sessions.get(ws);
    if (!s) return;
    this.sessions.delete(ws);
    if ([...this.sessions.values()].some((x) => x.room === s.room && x.playerId === s.playerId)) return; // another tab is open
    if (!this.rooms.has(s.room.code)) return;
    setConnected(s.room, s.playerId, false, this.opt.now());
    this.changed(s.room);
  }

  private attach(ws: WebSocket, room: Room, playerId: string, now: number): void {
    if (this.sessions.has(ws)) this.disconnect(ws);
    this.sessions.set(ws, { room, playerId });
    setConnected(room, playerId, true, now);
    this.changed(room);
  }

  /** Detach sockets whose player has left or been removed. */
  private dropRemoved(room: Room): void {
    for (const [ws, s] of this.sessions) {
      if (s.room !== room || getPlayer(room, s.playerId)) continue;
      this.sessions.delete(ws);
      this.send(ws, { type: 'closed', reason: 'removed' });
    }
  }

  private find(code: unknown): Room {
    const room = typeof code === 'string' ? this.rooms.get(code.trim().toUpperCase()) : undefined;
    if (!room) throw new GameError('ROOM_NOT_FOUND');
    return room;
  }

  private newCode(): string {
    for (;;) {
      const code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
      if (!this.rooms.has(code)) return code;
    }
  }

  // -- questions --------------------------------------------------------------

  private draw(room: Room, category: Settings['category'], difficulty: Settings['difficulty'], reason?: RoundQuestion['fallbackReason']): RoundQuestion {
    const { id, question } = drawFromBank(category, difficulty, room.settings.language, room.usedBank, reason);
    room.usedBank = [...room.usedBank, id].slice(-70);
    return question;
  }

  private generate(room: Room, playerId: string, payload: unknown, now: number): void {
    const job = beginGenerate(room, playerId, payload);
    room.lastActivity = now;
    const cur = room.game!.cur;
    const { writer } = this.opt;
    const finish = (make: () => RoundQuestion): void => {
      if (this.rooms.get(room.code) !== room || !isCurrentJob(room, cur, job)) return; // the round moved on
      cur.generating = false;
      cur.question = make();
      this.changed(room);
    };
    const bank = (reason: RoundQuestion['fallbackReason']) => (): RoundQuestion => this.draw(room, job.category, job.difficulty, reason);
    if (!writer) return finish(bank('not_configured'));
    if (!this.takeAiQuota(now)) return finish(bank('unavailable'));
    writer.write({ category: job.category, difficulty: job.difficulty, language: room.settings.language, avoid: room.recentTexts }).then(
      (q) => { room.recentTexts = [...room.recentTexts, q.text].slice(-30); finish(() => q); },
      (e: unknown) => { console.warn('AI question failed, using the bank:', e instanceof Error ? e.message : e); finish(bank('unavailable')); },
    );
  }

  private takeAiQuota(now: number): boolean {
    const day = new Date(now).toISOString().slice(0, 10);
    if (day !== this.aiDay) { this.aiDay = day; this.aiCount = 0; }
    return ++this.aiCount <= this.opt.aiDailyLimit;
  }

  // -- outgoing ---------------------------------------------------------------

  private changed(room: Room): void {
    room.rev++;
    this.dirty.add(room.code);
    const now = this.opt.now();
    for (const [ws, s] of this.sessions) {
      if (s.room === room) this.send(ws, { type: 'state', state: viewFor(room, s.playerId, now, this.opt.writer !== null) });
    }
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }

  // -- upkeep -----------------------------------------------------------------

  tickAll(): void {
    const now = this.opt.now();
    for (const room of this.rooms.values()) {
      try {
        if (this.expired(room, now)) this.deleteRoom(room);
        else if (tick(room, now)) this.changed(room);
      } catch (e) { console.error(`tick failed for room ${room.code}:`, e); }
    }
    this.createLimit.sweep(now);
    this.joinLimit.sweep(now);
  }

  private expired(room: Room, now: number): boolean {
    if (now - room.lastActivity > this.opt.idleRoomMs) return true;
    const live = room.players.filter((p) => !p.left);
    if (live.some((p) => p.connected)) return false;
    if (live.length === 0) return true;
    return now - Math.max(...live.map((p) => p.lastSeen)) > this.opt.emptyRoomMs;
  }

  private deleteRoom(room: Room): void {
    for (const [ws, s] of this.sessions) {
      if (s.room !== room) continue;
      this.sessions.delete(ws);
      this.send(ws, { type: 'closed', reason: 'expired' });
    }
    this.rooms.delete(room.code);
    this.dirty.delete(room.code);
    this.opt.db.deleteRoom(room.code);
  }

  flush(): void {
    const now = this.opt.now();
    for (const code of this.dirty) {
      const room = this.rooms.get(code);
      try { if (room) this.opt.db.saveRoom(room, now); } catch (e) { console.error('could not save room', code, e); }
    }
    this.dirty.clear();
  }

  close(): void {
    for (const t of this.timers) clearInterval(t);
    this.flush();
  }
}

function newIdentity(): { id: string; token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url');
  return { id: randomBytes(9).toString('base64url'), token, tokenHash: sha256(token) };
}
