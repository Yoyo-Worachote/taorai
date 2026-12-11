/** Connection to the game server: one socket, automatic reconnection, and the latest state for this player. */
import { useSyncExternalStore } from 'react';
import type { RoomView, ServerMessage, Settings } from '../../shared/types.ts';

export type Lost = 'expired' | 'removed' | 'invalid' | 'missing';
export interface Net {
  status: 'idle' | 'connecting' | 'online' | 'retrying';
  view: RoomView | null;
  lost: Lost | null;
  /** Server clock minus this device's clock, for countdowns. */
  clockOffset: number;
}
interface Seat { code: string; playerId: string; token: string }

let net: Net = { status: 'idle', view: null, lost: null, clockOffset: 0 };
const listeners = new Set<() => void>();
const set = (patch: Partial<Net>): void => { net = { ...net, ...patch }; for (const f of listeners) f(); };
export const useNet = (): Net => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => net);

export class NetError extends Error {}

let ws: WebSocket | null = null;
let opening: Promise<WebSocket> | null = null;
let seat: Seat | null = null;
let nextId = 1;
let retry = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();

const seatKey = (code: string): string => `taorai.seat.${code}`;
function loadSeat(code: string): Seat | null {
  try { return JSON.parse(localStorage.getItem(seatKey(code)) ?? 'null') as Seat | null; } catch { return null; }
}
export const hasSeat = (code: string): boolean => loadSeat(code) !== null;

function open(): Promise<WebSocket> {
  if (ws?.readyState === WebSocket.OPEN) return Promise.resolve(ws);
  opening ??= new Promise<WebSocket>((resolve, reject) => {
    const sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    const giveUp = setTimeout(() => sock.close(), 10_000);
    sock.onopen = () => { clearTimeout(giveUp); ws = sock; opening = null; resolve(sock); };
    sock.onmessage = (e) => receive(JSON.parse(String(e.data)) as ServerMessage);
    sock.onclose = () => {
      clearTimeout(giveUp);
      opening = null;
      reject(new NetError('OFFLINE'));
      if (ws === sock) ws = null;
      for (const [id, p] of pending) { pending.delete(id); clearTimeout(p.timer); p.reject(new NetError('OFFLINE')); }
      if (seat) scheduleRetry();
      else set({ status: 'idle' });
    };
  });
  return opening;
}

function receive(msg: ServerMessage): void {
  if (msg.type === 'state') set({ view: msg.state, status: 'online', clockOffset: msg.state.now - Date.now() });
  else if (msg.type === 'closed') lose(msg.reason);
  else {
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    clearTimeout(p.timer);
    if (msg.ok) p.resolve(msg.data);
    else p.reject(new NetError(msg.error));
  }
}

async function request<R = unknown>(type: string, payload?: unknown): Promise<R> {
  const sock = await open();
  const id = nextId++;
  return new Promise<R>((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new NetError('OFFLINE')); }, 10_000);
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer });
    sock.send(JSON.stringify({ id, type, payload }));
  });
}

function scheduleRetry(): void {
  set({ status: 'retrying' });
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => void resume(), Math.min(8000, 400 * 2 ** retry++));
}

async function resume(): Promise<void> {
  const mine = seat;
  if (!mine) return;
  try {
    await request('resume', mine);
    retry = 0;
  } catch (e) {
    if (seat !== mine) return;
    const code = e instanceof NetError ? e.message : '';
    if (code === 'SESSION_INVALID') lose('invalid');
    else if (code === 'ROOM_NOT_FOUND') lose('missing');
    else scheduleRetry();
  }
}

function lose(lost: Lost): void {
  if (seat) localStorage.removeItem(seatKey(seat.code));
  seat = null;
  set({ view: null, lost, status: 'idle' });
}

function takeSeat(s: Seat): void {
  seat = s;
  retry = 0;
  localStorage.setItem(seatKey(s.code), JSON.stringify(s));
}

// ---- used by the screens ----------------------------------------------------

export async function createRoom(name: string, settings: Partial<Settings>): Promise<string> {
  leaveLocally();
  const s = await request<Seat>('create', { name, settings });
  takeSeat(s);
  return s.code;
}
export async function joinRoom(code: string, name: string): Promise<string> {
  leaveLocally();
  const s = await request<Seat>('join', { code, name });
  takeSeat(s);
  return s.code;
}
/** Go back to a seat this browser already has. */
export function enterRoom(code: string): void {
  if (seat?.code === code) return;
  leaveLocally();
  seat = loadSeat(code);
  if (!seat) return;
  set({ status: 'connecting' });
  void resume();
}
/** Walk away without giving up the seat, so it can be resumed. */
export function leaveLocally(): void {
  clearTimeout(retryTimer);
  const had = seat;
  seat = null;
  set({ view: null, lost: null, status: 'idle' });
  if (had) dropSocket();
}
function dropSocket(): void {
  if (!ws) return;
  ws.onclose = ws.onmessage = null; // its closing must not disturb the next connection
  ws.close();
  ws = null;
  for (const [id, p] of pending) { pending.delete(id); clearTimeout(p.timer); p.reject(new NetError('OFFLINE')); }
}
export async function leaveForGood(): Promise<void> {
  const code = seat?.code;
  try { await request('leave'); } catch { /* the seat will time out on the server */ }
  if (code) localStorage.removeItem(seatKey(code));
  leaveLocally();
}
export const send = (type: string, payload?: unknown): Promise<unknown> => request(type, payload);

// Phones freeze background tabs: check the connection as soon as we are visible again.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !seat) return;
  if (ws?.readyState === WebSocket.OPEN) request('ping').catch(() => ws?.close());
  else { clearTimeout(retryTimer); void resume(); }
});
window.addEventListener('online', () => { if (seat && ws?.readyState !== WebSocket.OPEN) { clearTimeout(retryTimer); void resume(); } });
