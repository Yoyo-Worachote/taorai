/**
 * The authoritative game state machine. Pure in-memory logic: no sockets, no clock of its own
 * (callers pass `now`), so every rule can be unit-tested.
 */
import { randomInt } from 'node:crypto';
import { buildRotation, buildSlots, findWinningSlot, rankByScore, redealRotation, scoreRound } from '../shared/engine.ts';
import { cleanNumber, parseNumber } from '../shared/numbers.ts';
import { cleanQuestion } from '../shared/questions.ts';
import {
  CATEGORIES, DEFAULT_SETTINGS, DIFFICULTIES, MARKERS, MAX_PLAYERS, MAX_ROUNDS, MIN_PLAYERS, NAME_MAX, TIMER_OPTIONS,
  type CategoryChoice, type DifficultyChoice, type GameRecord, type Phase, type PlayerStats, type RoomView, type RoundQuestion,
  type RoundResult, type Settings, type Slot, type SlotId,
} from '../shared/types.ts';

export class GameError extends Error {
  code: string;
  constructor(code: string) { super(code); this.code = code; }
}
const fail = (code: string): never => { throw new GameError(code); };

/** Not waited for once disconnected this long. */
export const AWAY_MS = 45_000;
/** Host role moves on after this long offline. */
export const HOST_GRACE_MS = 30_000;
export const REVEAL_MS = 8_000;
export const SHOWDOWN_MS = 20_000;
const HISTORY_MAX = 10;

export interface Player {
  id: string; name: string; color: number; tokenHash: string;
  ready: boolean; connected: boolean; lastSeen: number; left: boolean;
}
export interface RoundState {
  setterId: string;
  question: RoundQuestion | null;
  generating: boolean;
  genId: number;
  eligible: string[];
  guesses: Record<string, { value: number; locked: boolean }>;
  slots: Slot[];
  bets: Record<string, { slots: SlotId[]; locked: boolean }>;
  autoLocked: string[];
}
interface Game {
  playerIds: string[];
  rotation: string[];
  round: number;
  results: RoundResult[];
  cur: RoundState;
}
export interface Room {
  code: string; hostId: string; settings: Settings; players: Player[]; order: string[];
  phase: Phase; deadline: number | null; game: Game | null; history: GameRecord[];
  usedBank: string[]; recentTexts: string[]; rev: number; createdAt: number; lastActivity: number;
}

// ---- membership -------------------------------------------------------------

export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return fail('NAME_INVALID');
  const name = raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu, '').replace(/\s+/g, ' ').trim();
  if (name.length < 1 || [...name].length > NAME_MAX) return fail('NAME_INVALID');
  return name;
}
const nameKey = (n: string): string => n.normalize('NFKC').toLocaleLowerCase('en');

export function createRoom(code: string, host: { id: string; name: string; tokenHash: string }, settings: unknown, now: number): Room {
  const room: Room = {
    code, hostId: host.id, settings: { ...DEFAULT_SETTINGS }, players: [], order: [], phase: 'lobby', deadline: null, game: null,
    history: [], usedBank: [], recentTexts: [], rev: 0, createdAt: now, lastActivity: now,
  };
  addPlayer(room, host, now);
  room.settings = cleanSettings(settings, room.settings);
  return room;
}

export function addPlayer(room: Room, p: { id: string; name: string; tokenHash: string }, now: number): Player {
  const name = cleanName(p.name);
  const active = room.players.filter((x) => !x.left);
  if (active.length >= MAX_PLAYERS) fail('ROOM_FULL');
  if (active.some((x) => nameKey(x.name) === nameKey(name))) fail('NAME_TAKEN');
  const used = new Set(active.map((x) => x.color));
  let color = 0;
  while (used.has(color)) color++;
  const player: Player = { id: p.id, name, color, tokenHash: p.tokenHash, ready: false, connected: false, lastSeen: now, left: false };
  room.players.push(player);
  room.order.push(p.id);
  return player;
}

export const getPlayer = (room: Room, id: string): Player | undefined => room.players.find((p) => p.id === id && !p.left);

export function setConnected(room: Room, id: string, connected: boolean, now: number): void {
  const p = getPlayer(room, id);
  if (!p) return;
  p.connected = connected;
  p.lastSeen = now;
}

export function cleanSettings(raw: unknown, base: Settings): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = <T>(v: unknown, allowed: readonly T[], d: T): T => (allowed.includes(v as T) ? (v as T) : d);
  const rounds = typeof r.rounds === 'number' && Number.isInteger(r.rounds) && r.rounds >= 1 && r.rounds <= MAX_ROUNDS ? r.rounds : base.rounds;
  return {
    rounds,
    mode: pick(r.mode, ['ai', 'custom', 'mixed'] as const, base.mode),
    language: pick(r.language, ['th', 'en'] as const, base.language),
    category: pick<CategoryChoice>(r.category, [...CATEGORIES, 'random'], base.category),
    difficulty: pick<DifficultyChoice>(r.difficulty, [...DIFFICULTIES, 'mixed'], base.difficulty),
    allowSelfBet: typeof r.allowSelfBet === 'boolean' ? r.allowSelfBet : base.allowSelfBet,
    publicBets: typeof r.publicBets === 'boolean' ? r.publicBets : base.publicBets,
    guessSeconds: pick(r.guessSeconds, TIMER_OPTIONS, base.guessSeconds),
    betSeconds: pick(r.betSeconds, TIMER_OPTIONS, base.betSeconds),
  };
}

/** Who would play if the game started now, in setter order. */
function starters(room: Room): string[] {
  return room.order.filter((id) => getPlayer(room, id)?.connected);
}

function transferHost(room: Room): void {
  const next = room.players.find((p) => !p.left && p.connected && p.id !== room.hostId);
  if (next) room.hostId = next.id;
}

export function removePlayer(room: Room, id: string, now: number): void {
  const p = getPlayer(room, id);
  if (!p) return;
  const g = room.game;
  p.connected = false;
  if (room.hostId === id) transferHost(room);
  if (g?.playerIds.includes(id)) p.left = true; // keep the row: results still refer to it
  else room.players = room.players.filter((x) => x.id !== id);
  room.order = room.order.filter((x) => x !== id);
  if (!g || !p.left || room.phase === 'final') return;

  const remaining = g.playerIds.filter((x) => getPlayer(room, x));
  if (remaining.length < 2) return finishGame(room, now);
  const reassign = room.phase === 'prepare' && g.cur.setterId === id;
  g.rotation = redealRotation(g.rotation, reassign ? g.round : g.round + 1, remaining);
  if (reassign) return startPrepare(room);
  if (room.phase === 'guessing') delete g.cur.guesses[id];
  maybeAdvance(room, now);
}

// ---- phase transitions ------------------------------------------------------

function startPrepare(room: Room): void {
  const g = room.game!;
  room.phase = 'prepare';
  room.deadline = null;
  g.cur = { setterId: g.rotation[g.round], question: null, generating: false, genId: 0, eligible: [], guesses: {}, slots: [], bets: {}, autoLocked: [] };
}

function startGuessing(room: Room, now: number): void {
  const g = room.game!;
  g.cur.generating = false;
  g.cur.genId++;
  g.cur.eligible = g.playerIds.filter((id) => id !== g.cur.setterId && getPlayer(room, id));
  room.recentTexts = [...room.recentTexts, g.cur.question!.text].slice(-30);
  room.phase = 'guessing';
  room.deadline = room.settings.guessSeconds ? now + room.settings.guessSeconds * 1000 : null;
}

function endGuessing(room: Room, now: number): void {
  const { cur } = room.game!;
  for (const [id, g] of Object.entries(cur.guesses)) {
    if (!g.locked) { g.locked = true; cur.autoLocked.push(id); }
  }
  cur.slots = buildSlots(Object.fromEntries(Object.entries(cur.guesses).map(([id, g]) => [id, g.value])));
  if (cur.slots.length === 1) return showResults(room); // nobody guessed: void round
  room.phase = 'reveal';
  room.deadline = now + REVEAL_MS;
}

function startBetting(room: Room, now: number): void {
  room.phase = 'betting';
  room.deadline = room.settings.betSeconds ? now + room.settings.betSeconds * 1000 : null;
}

function endBetting(room: Room, now: number): void {
  for (const b of Object.values(room.game!.cur.bets)) b.locked = true;
  room.phase = 'showdown';
  room.deadline = now + SHOWDOWN_MS;
}

const betMap = (cur: RoundState): Record<string, SlotId[]> => Object.fromEntries(Object.entries(cur.bets).map(([id, b]) => [id, b.slots]));

function showResults(room: Room): void {
  const g = room.game!;
  const { cur } = g;
  const q = cur.question!;
  const winningSlot = findWinningSlot(cur.slots, q.answer);
  const bets = betMap(cur);
  g.results.push({
    round: g.round, setterId: cur.setterId, question: q, slots: cur.slots, bets, autoLocked: cur.autoLocked, winningSlot,
    scores: scoreRound(cur.slots, bets, winningSlot, q.answer, cur.eligible),
  });
  room.phase = 'results';
  room.deadline = null;
}

function finishGame(room: Room, now: number): void {
  room.phase = 'final';
  room.deadline = null;
  const g = room.game!;
  if (g.results.length) room.history = [{ endedAt: now, rounds: g.results.length, standings: standings(room) }, ...room.history].slice(0, HISTORY_MAX);
}

const isAway = (p: Player, now: number): boolean => !p.connected && now - p.lastSeen > AWAY_MS;

/** Move on when nobody present still has something to lock. */
function maybeAdvance(room: Room, now: number): void {
  if (room.phase !== 'guessing' && room.phase !== 'betting') return;
  const { cur } = room.game!;
  const entries = room.phase === 'guessing' ? cur.guesses : cur.bets;
  const waiting = cur.eligible.some((id) => {
    const p = getPlayer(room, id);
    return p && !isAway(p, now) && !entries[id]?.locked;
  });
  const anyLocked = cur.eligible.some((id) => entries[id]?.locked);
  if (waiting || !anyLocked) return;
  if (room.phase === 'guessing') endGuessing(room, now);
  else endBetting(room, now);
}

/** Time-driven changes. Returns true when anything changed. */
export function tick(room: Room, now: number): boolean {
  const before = `${room.phase}|${room.hostId}|${room.deadline}`;
  const host = getPlayer(room, room.hostId);
  if (!host || (!host.connected && now - host.lastSeen > HOST_GRACE_MS)) transferHost(room);
  if (room.deadline !== null && now >= room.deadline) {
    if (room.phase === 'guessing') endGuessing(room, now);
    else if (room.phase === 'reveal') startBetting(room, now);
    else if (room.phase === 'betting') endBetting(room, now);
    else if (room.phase === 'showdown') showResults(room);
  }
  maybeAdvance(room, now);
  return before !== `${room.phase}|${room.hostId}|${room.deadline}`;
}

// ---- player actions ---------------------------------------------------------

export function act(room: Room, playerId: string, type: string, payload: unknown, now: number): void {
  const me = getPlayer(room, playerId) ?? fail('NOT_IN_ROOM');
  const p = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const g = room.game;
  const isHost = room.hostId === playerId;
  const needHost = (): void => { if (!isHost) fail('HOST_ONLY'); };
  const needPhase = (...phases: Phase[]): void => { if (!phases.includes(room.phase)) fail('WRONG_PHASE'); };
  const needSetter = (): void => { if (g?.cur.setterId !== playerId) fail('SETTER_ONLY'); };
  const needSetterOrHost = (): void => { if (g?.cur.setterId !== playerId && !isHost) fail('SETTER_ONLY'); };
  const needGuesser = (): void => { if (!g?.cur.eligible.includes(playerId)) fail('NOT_ELIGIBLE'); };
  room.lastActivity = now;

  switch (type) {
    case 'ready':
      needPhase('lobby');
      me.ready = p.ready === true;
      return;
    case 'settings':
      needHost(); needPhase('lobby');
      room.settings = cleanSettings(p, room.settings);
      return;
    case 'shuffle':
      needHost(); needPhase('lobby');
      for (let i = room.order.length - 1; i > 0; i--) {
        const j = randomInt(i + 1);
        [room.order[i], room.order[j]] = [room.order[j], room.order[i]];
      }
      return;
    case 'kick': {
      needHost();
      if (typeof p.playerId !== 'string' || p.playerId === playerId || !getPlayer(room, p.playerId)) fail('BAD_REQUEST');
      removePlayer(room, p.playerId as string, now);
      return;
    }
    case 'leave':
      removePlayer(room, playerId, now);
      return;
    case 'start': {
      needHost(); needPhase('lobby');
      const ids = starters(room);
      if (ids.length < MIN_PLAYERS) fail('NEED_PLAYERS');
      room.game = { playerIds: ids, rotation: buildRotation(ids, room.settings.rounds), round: 0, results: [], cur: null as unknown as RoundState };
      startPrepare(room);
      return;
    }
    case 'propose': {
      needPhase('prepare'); needSetter();
      if (room.settings.mode === 'ai') fail('MODE');
      const res = cleanQuestion(p.question);
      if (!res.ok) return fail(res.error);
      g!.cur.question = { ...res.question, origin: 'custom' };
      g!.cur.generating = false;
      g!.cur.genId++;
      return;
    }
    case 'approve':
      needPhase('prepare'); needSetter();
      if (!g!.cur.question || g!.cur.generating) fail('NO_QUESTION');
      startGuessing(room, now);
      return;
    case 'guess': {
      needPhase('guessing'); needGuesser();
      const cur = g!.cur;
      if (cur.guesses[playerId]?.locked) fail('ALREADY_LOCKED');
      const value = typeof p.value === 'string' ? parseNumber(p.value) : cleanNumber(p.value);
      if (value === null) return fail('GUESS_INVALID');
      if (cur.question!.integerOnly && !Number.isInteger(value)) fail('GUESS_INTEGER');
      cur.guesses[playerId] = { value, locked: p.lock === true };
      maybeAdvance(room, now);
      return;
    }
    case 'reopenGuess': {
      needHost(); needPhase('guessing');
      const gs = Object.hasOwn(g!.cur.guesses, String(p.playerId)) ? g!.cur.guesses[String(p.playerId)] : undefined;
      if (!gs?.locked) return fail('BAD_REQUEST');
      gs.locked = false;
      return;
    }
    case 'endPhase':
      needHost(); needPhase('guessing', 'betting');
      if (room.phase === 'guessing') endGuessing(room, now);
      else endBetting(room, now);
      return;
    case 'openBetting':
      needPhase('reveal'); needSetterOrHost();
      startBetting(room, now);
      return;
    case 'bet': {
      needPhase('betting'); needGuesser();
      const cur = g!.cur;
      if (cur.bets[playerId]?.locked) fail('ALREADY_LOCKED');
      const slots = p.slots;
      if (!Array.isArray(slots) || slots.length > MARKERS) return fail('BET_INVALID');
      for (const id of slots) {
        const slot = cur.slots.find((s) => s.id === id);
        if (!slot) return fail('BET_INVALID');
        if (!room.settings.allowSelfBet && slot.playerIds.includes(playerId)) fail('BET_SELF');
      }
      cur.bets[playerId] = { slots: slots as SlotId[], locked: p.lock === true };
      maybeAdvance(room, now);
      return;
    }
    case 'revealAnswer':
      needPhase('showdown'); needSetterOrHost();
      showResults(room);
      return;
    case 'next':
      needPhase('results'); needSetterOrHost();
      if (g!.round + 1 >= g!.rotation.length) return finishGame(room, now);
      g!.round++;
      startPrepare(room);
      return;
    case 'rematch': {
      needHost(); needPhase('final');
      // Whoever comes after the last setter goes first next time.
      const last = g!.rotation[g!.round];
      room.players = room.players.filter((x) => !x.left);
      for (const x of room.players) x.ready = false;
      const at = room.order.indexOf(last);
      if (at >= 0) room.order = [...room.order.slice(at + 1), ...room.order.slice(0, at + 1)];
      room.game = null;
      room.phase = 'lobby';
      return;
    }
    default:
      fail('BAD_REQUEST');
  }
}

// ---- question generation (the async work happens in the hub) ----------------

export interface GenJob { genId: number; category: CategoryChoice; difficulty: DifficultyChoice }

export function beginGenerate(room: Room, playerId: string, payload: unknown): GenJob {
  if (room.phase !== 'prepare') return fail('WRONG_PHASE');
  const cur = room.game!.cur;
  if (cur.setterId !== playerId) fail('SETTER_ONLY');
  if (room.settings.mode === 'custom') fail('MODE');
  if (cur.generating) fail('BUSY');
  const s = cleanSettings(payload, room.settings);
  cur.generating = true;
  cur.genId++;
  return { genId: cur.genId, category: s.category, difficulty: s.difficulty };
}

/** True while `job` is still the latest request of the round being prepared. */
export const isCurrentJob = (room: Room, cur: RoundState, job: GenJob): boolean => room.game?.cur === cur && room.phase === 'prepare' && cur.genId === job.genId;

/** Host rescue when the setter vanished: nobody sees the question first, and the setter still sits out. */
export function houseQuestion(room: Room, playerId: string, draw: () => RoundQuestion, now: number): void {
  if (room.phase !== 'prepare') fail('WRONG_PHASE');
  if (room.hostId !== playerId) fail('HOST_ONLY');
  const cur = room.game!.cur;
  if (getPlayer(room, cur.setterId)?.connected) fail('SETTER_PRESENT');
  cur.question = draw();
  startGuessing(room, now);
}

// ---- views ------------------------------------------------------------------

export function standings(room: Room): PlayerStats[] {
  const g = room.game;
  if (!g) return [];
  return rankByScore(g.playerIds.map((id) => {
    const rows = g.results.map((r) => r.scores[id]);
    const sum = (f: (s: NonNullable<(typeof rows)[number]>) => number): number => rows.reduce((n, s) => n + (s ? f(s) : 0), 0);
    return {
      playerId: id, name: room.players.find((p) => p.id === id)?.name ?? '?',
      total: sum((s) => s.total), perRound: rows.map((s) => s?.total ?? 0),
      winningEstimates: sum((s) => s.ownerBonus), exactAnswers: sum((s) => s.exactBonus),
      markersPlaced: sum((s) => s.markersPlaced), markersWon: sum((s) => s.markersWon),
    };
  }));
}

/** Everything `playerId` may know, and nothing else. */
export function viewFor(room: Room, playerId: string, now: number, aiAvailable: boolean): RoomView {
  const g = room.game;
  const cur = g?.cur ?? null;
  const ph = room.phase;
  const playing = ph !== 'lobby' && ph !== 'prepare' && ph !== 'final';
  const guessesShown = ph === 'reveal' || ph === 'betting' || ph === 'showdown';
  const betsShown = ph === 'showdown' || (ph === 'betting' && room.settings.publicBets);
  const isSetter = cur?.setterId === playerId;
  const q = cur?.question ?? null;
  const table = g ? standings(room) : [];
  const score = new Map(table.map((s) => [s.playerId, s.total]));
  const entries = cur ? (ph === 'guessing' ? cur.guesses : ph === 'betting' ? cur.bets : {}) : {};
  return {
    rev: room.rev, code: room.code, now, you: playerId, phase: ph, settings: room.settings,
    players: room.players.map((p) => ({
      id: p.id, name: p.name, color: p.color, ready: p.ready, connected: p.connected, isHost: p.id === room.hostId,
      inGame: g ? g.playerIds.includes(p.id) : true, left: p.left, score: score.get(p.id) ?? 0,
    })),
    rotation: g ? g.rotation : buildRotation(starters(room), room.settings.rounds),
    aiAvailable,
    round: g?.round ?? 0,
    setterId: cur?.setterId ?? null,
    deadline: room.deadline,
    question: playing && q ? { text: q.text, unit: q.unit, category: q.category, difficulty: q.difficulty, integerOnly: q.integerOnly, origin: q.origin } : null,
    secret: isSetter && ph !== 'results' && ph !== 'final' && ph !== 'lobby' ? q : null,
    generating: isSetter && ph === 'prepare' ? cur.generating : false,
    eligible: playing && cur ? cur.eligible.filter((id) => getPlayer(room, id)) : [],
    locked: Object.keys(entries).filter((id) => entries[id].locked),
    myGuess: playing ? (cur?.guesses[playerId]?.value ?? null) : null,
    slots: guessesShown ? cur!.slots : null,
    autoLocked: guessesShown ? cur!.autoLocked : [],
    myBets: cur && (ph === 'betting' || ph === 'showdown') ? (cur.bets[playerId]?.slots ?? []) : [],
    bets: betsShown ? betMap(cur!) : null,
    result: ph === 'results' ? g!.results.at(-1)! : null,
    standings: ph === 'results' || ph === 'final' ? table : null,
    history: ph === 'lobby' || ph === 'final' ? room.history : [],
  };
}

/** After a server restart nobody is connected yet and any question being written is lost. */
export function reviveRoom(room: Room, now: number): Room {
  for (const p of room.players) { p.connected = false; p.lastSeen = now; }
  if (room.game?.cur) room.game.cur.generating = false;
  if (room.deadline !== null) room.deadline = Math.max(room.deadline, now + 15_000);
  return room;
}
