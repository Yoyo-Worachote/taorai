import { beforeEach, describe, expect, it } from 'vitest';
import { AWAY_MS, HOST_GRACE_MS, REVEAL_MS, SHOWDOWN_MS, act, addPlayer, beginGenerate, createRoom, houseQuestion, setConnected, standings, tick, viewFor, type Room } from '../../server/room.ts';
import type { RoundQuestion, Settings } from '../../shared/types.ts';

let room: Room;
let t = 1000;
const Q = (answer: number, extra = {}) => ({ text: 'How many?', answer, unit: 'kg', explanation: 'SECRET-EXPL', source: 'SECRET-SRC', ...extra });
const house: RoundQuestion = { text: 'House?', answer: 5, unit: '', category: null, difficulty: null, explanation: '', source: '', integerOnly: false, origin: 'bank' };
const join = (id: string) => { addPlayer(room, { id, name: `N${id}`, tokenHash: 'TOKENHASH' }, t); setConnected(room, id, true, t); };
const go = (who: string, type: string, payload?: unknown) => act(room, who, type, payload, t);
const err = (f: () => unknown): string => { try { f(); } catch (e) { return (e as { code?: string }).code ?? String(e); } return 'none'; };
const setup = (n = 4, settings: Partial<Settings> = {}) => {
  t = 1000;
  room = createRoom('ABCDE', { id: 'A', name: 'NA', tokenHash: 'TOKENHASH' }, { mode: 'custom', rounds: 4, ...settings }, t);
  setConnected(room, 'A', true, t);
  for (const id of ['B', 'C', 'D', 'E', 'F'].slice(0, n - 1)) join(id);
};
const ask = (answer: number, extra = {}) => { const s = room.game!.cur.setterId; go(s, 'propose', { question: Q(answer, extra) }); go(s, 'approve'); };
const guess = (who: string, value: unknown, lock = true) => go(who, 'guess', { value, lock });
const bet = (who: string, slots: unknown, lock = true) => go(who, 'bet', { slots, lock });

beforeEach(() => setup());

describe('lobby', () => {
  it('rejects bad and duplicate names, ignoring case and width', () => {
    for (const name of ['', '   ', '‮', 'x'.repeat(21), 5]) expect(err(() => addPlayer(room, { id: 'z', name: name as string, tokenHash: '' }, t))).toBe('NAME_INVALID');
    expect(err(() => addPlayer(room, { id: 'z', name: ' nA ', tokenHash: '' }, t))).toBe('NAME_TAKEN');
    expect(err(() => addPlayer(room, { id: 'z', name: 'ＮＡ', tokenHash: '' }, t))).toBe('NAME_TAKEN');
  });
  it('holds at most ten players', () => {
    for (let i = room.players.length; i < 10; i++) join(`x${i}`);
    expect(err(() => join('y'))).toBe('ROOM_FULL');
  });
  it('needs three connected players', () => {
    setup(3); setConnected(room, 'C', false, t);
    expect(err(() => go('A', 'start'))).toBe('NEED_PLAYERS');
    setConnected(room, 'C', true, t); go('A', 'start');
    expect(room.phase).toBe('prepare');
  });
  it('only lets the host change settings, start, shuffle or remove', () => {
    for (const type of ['settings', 'start', 'shuffle', 'kick']) expect(err(() => go('B', type, { playerId: 'A' }))).toBe('HOST_ONLY');
    go('A', 'settings', { rounds: 7, mode: 'nope', guessSeconds: 13, hack: 1 });
    expect(room.settings).toMatchObject({ rounds: 7, mode: 'custom', guessSeconds: 0 });
    expect(room.settings).not.toHaveProperty('hack');
    for (const rounds of [0, -1, 1.5, 51, '6']) { go('A', 'settings', { rounds }); expect(room.settings.rounds).toBe(7); }
  });
  it('tracks ready, previews the rotation, removes players', () => {
    go('B', 'ready', { ready: true });
    const v = viewFor(room, 'A', t, false);
    expect(v.players[1].ready).toBe(true);
    expect(v.rotation).toEqual(['A', 'B', 'C', 'D']);
    go('A', 'kick', { playerId: 'D' });
    expect(viewFor(room, 'A', t, false).rotation).toEqual(['A', 'B', 'C', 'A']);
    expect(err(() => go('D', 'ready'))).toBe('NOT_IN_ROOM');
  });
});

describe('a round', () => {
  beforeEach(() => go('A', 'start'));

  it('plays through every phase and scores on the server', () => {
    expect(room.phase).toBe('prepare');
    ask(50);
    expect(room.phase).toBe('guessing');
    guess('B', '40'); guess('C', 40); expect(room.phase).toBe('guessing');
    guess('D', 50); expect(room.phase).toBe('reveal');
    go('A', 'openBetting');
    bet('B', ['g:50', 'g:50']); bet('C', []); bet('D', ['low']);
    expect(room.phase).toBe('showdown');
    go('A', 'revealAnswer');
    const r = viewFor(room, 'B', t, false).result!;
    expect(r.winningSlot).toBe('g:50');
    expect(r.scores.B.total).toBe(2); expect(r.scores.C.total).toBe(0); expect(r.scores.D.total).toBe(2);
    expect(r.scores).not.toHaveProperty('A');
    go('A', 'next'); expect(room.game!.cur.setterId).toBe('B');
  });

  it('keeps the setter out of guessing and betting', () => {
    ask(50);
    expect(err(() => guess('A', 1))).toBe('NOT_ELIGIBLE');
    for (const p of ['B', 'C', 'D']) guess(p, 1);
    go('A', 'openBetting');
    expect(err(() => bet('A', ['g:1']))).toBe('NOT_ELIGIBLE');
  });

  it('only the setter can write and approve', () => {
    expect(err(() => go('B', 'propose', { question: Q(1) }))).toBe('SETTER_ONLY');
    expect(err(() => go('A', 'approve'))).toBe('NO_QUESTION');
    go('A', 'propose', { question: Q(1) });
    expect(err(() => go('B', 'approve'))).toBe('SETTER_ONLY');
    expect(err(() => go('A', 'propose', { question: Q('x' as never) }))).toBe('QUESTION_ANSWER');
  });

  it('lets guesses change until locked, and the host can reopen one', () => {
    ask(50);
    guess('B', 1, false); guess('B', 2, false); guess('B', 3);
    expect(err(() => guess('B', 4))).toBe('ALREADY_LOCKED');
    expect(err(() => go('C', 'reopenGuess', { playerId: 'B' }))).toBe('HOST_ONLY');
    go('A', 'reopenGuess', { playerId: 'B' });
    guess('B', 9); expect(room.game!.cur.guesses.B.value).toBe(9);
    expect(err(() => go('A', 'reopenGuess', { playerId: '__proto__' }))).toBe('BAD_REQUEST');
  });

  it('validates guesses', () => {
    ask(50, { integerOnly: true });
    for (const v of ['', 'abc', NaN, null, {}, 1e16]) expect(err(() => guess('B', v))).toBe('GUESS_INVALID');
    expect(err(() => guess('B', 1.5))).toBe('GUESS_INTEGER');
  });

  it('validates bets', () => {
    ask(50);
    for (const p of ['B', 'C', 'D']) guess(p, p === 'B' ? 10 : 20);
    go('A', 'openBetting');
    for (const bad of [['g:10', 'g:10', 'g:10'], ['g:99'], 'g:10', null, [1], [{}]]) expect(err(() => bet('B', bad))).toBe('BET_INVALID');
    bet('B', ['g:10', 'low'], false); bet('B', ['g:20'], true);
    expect(err(() => bet('B', ['g:10']))).toBe('ALREADY_LOCKED');
    bet('C', ['g:20', 'g:20']); bet('D', []);
    expect(room.phase).toBe('showdown');
  });

  it('refuses actions in the wrong phase', () => {
    for (const type of ['openBetting', 'revealAnswer', 'next', 'endPhase', 'rematch']) expect(err(() => go('A', type))).toBe('WRONG_PHASE');
    ask(50);
    expect(err(() => go('A', 'approve'))).toBe('WRONG_PHASE');
    expect(err(() => bet('B', []))).toBe('WRONG_PHASE');
    expect(err(() => go('A', 'score', { A: 99 }))).toBe('BAD_REQUEST');
  });

  it('is void, not broken, when nobody guesses', () => {
    ask(50); go('A', 'endPhase');
    expect(room.phase).toBe('results');
    expect(viewFor(room, 'B', t, false).result!.winningSlot).toBeNull();
    go('A', 'next'); expect(room.phase).toBe('prepare');
  });

  it('flags drafts that were locked automatically', () => {
    ask(50); guess('B', 5, false); guess('C', 6);
    go('A', 'endPhase');
    const v = viewFor(room, 'D', t, false);
    expect(v.autoLocked).toEqual(['B']);
    expect(v.slots!.map((s) => s.value)).toEqual([null, 5, 6]);
  });
});

describe('settings that change the rules', () => {
  it('can forbid betting on your own estimate', () => {
    setup(4, { allowSelfBet: false }); go('A', 'start'); ask(50);
    guess('B', 1); guess('C', 2); guess('D', 1); go('A', 'openBetting');
    expect(err(() => bet('B', ['g:1']))).toBe('BET_SELF');
    bet('B', ['g:2', 'low']);
  });
  it('shows live bets only in public mode', () => {
    for (const publicBets of [false, true]) {
      setup(4, { publicBets }); go('A', 'start'); ask(50);
      for (const p of ['B', 'C', 'D']) guess(p, 1);
      go('A', 'openBetting'); bet('B', ['low'], false);
      expect(viewFor(room, 'C', t, false).bets).toEqual(publicBets ? { B: ['low'] } : null);
    }
  });
  it('runs timers', () => {
    setup(4, { guessSeconds: 30, betSeconds: 30 }); go('A', 'start'); ask(50);
    guess('B', 1, false);
    expect(tick(room, t + 29_000)).toBe(false);
    expect(tick(room, t + 30_000)).toBe(true); expect(room.phase).toBe('reveal');
    tick(room, (t += 30_000 + REVEAL_MS)); expect(room.phase).toBe('betting');
    bet('B', ['g:1'], false);
    tick(room, (t += 30_000)); expect(room.phase).toBe('showdown');
    tick(room, (t += SHOWDOWN_MS)); expect(room.phase).toBe('results');
    expect(viewFor(room, 'C', t, false).result!.scores.B.total).toBe(2);
  });
  it('enforces the question mode', () => {
    setup(4, { mode: 'ai' }); go('A', 'start');
    expect(err(() => go('A', 'propose', { question: Q(1) }))).toBe('MODE');
    expect(err(() => beginGenerate(room, 'B', {}))).toBe('SETTER_ONLY');
    beginGenerate(room, 'A', {}); expect(err(() => beginGenerate(room, 'A', {}))).toBe('BUSY');
    setup(4, { mode: 'custom' }); go('A', 'start');
    expect(err(() => beginGenerate(room, 'A', {}))).toBe('MODE');
  });
});

describe('privacy: nobody sees what they should not', () => {
  const leak = (who: string) => JSON.stringify(viewFor(room, who, t, false));
  const SECRET = 987654;
  it('hides the answer from everyone but the setter until results', () => {
    setup(4); go('B', 'ready', { ready: true }); go('A', 'start');
    addPlayer(room, { id: 'Z', name: 'Late', tokenHash: 'TOKENHASH' }, t); setConnected(room, 'Z', true, t);
    const check = () => {
      for (const who of ['B', 'C', 'D', 'Z']) expect(leak(who)).not.toMatch(/987654|SECRET/);
      expect(viewFor(room, 'A', t, false).secret!.answer).toBe(SECRET);
    };
    go('A', 'propose', { question: Q(SECRET) }); check();
    expect(viewFor(room, 'B', t, false).question).toBeNull();
    go('A', 'approve'); check();
    for (const p of ['B', 'C', 'D']) guess(p, 111222);
    check(); go('A', 'openBetting'); check();
    for (const p of ['B', 'C', 'D']) bet(p, []);
    expect(room.phase).toBe('showdown'); check();
    go('A', 'revealAnswer'); expect(leak('B')).toContain('987654');
  });
  it('hides guesses until the reveal, from the setter too', () => {
    go('A', 'start'); ask(50); guess('B', 424242); guess('C', 535353, false);
    for (const who of ['A', 'C', 'D']) expect(leak(who)).not.toContain('424242');
    expect(leak('B')).not.toContain('535353');
    expect(viewFor(room, 'A', t, false).locked).toEqual(['B']);
    expect(viewFor(room, 'B', t, false).myGuess).toBe(424242);
  });
  it('hides bets until they are all locked', () => {
    go('A', 'start'); ask(50); for (const p of ['B', 'C', 'D']) guess(p, 1);
    go('A', 'openBetting'); bet('B', ['low', 'low']);
    expect(viewFor(room, 'C', t, false)).toMatchObject({ bets: null, myBets: [], locked: ['B'] });
    expect(viewFor(room, 'B', t, false).myBets).toEqual(['low', 'low']);
  });
  it('never sends session secrets', () => { for (const who of ['A', 'B']) expect(leak(who)).not.toMatch(/TOKENHASH|tokenHash|usedBank/); });
});

describe('people coming and going', () => {
  it('moves the host on when they leave or stay offline', () => {
    go('A', 'leave'); expect(room.hostId).toBe('B');
    setConnected(room, 'B', false, t);
    tick(room, t + HOST_GRACE_MS); expect(room.hostId).toBe('B');
    tick(room, t + HOST_GRACE_MS + 1); expect(room.hostId).toBe('C');
  });
  it('replaces a setter who leaves before asking', () => {
    go('A', 'start'); go('A', 'leave');
    expect(room.phase).toBe('prepare');
    expect(room.game!.rotation).toHaveLength(4);
    expect(room.game!.rotation).not.toContain('A');
    expect(room.game!.cur.setterId).toBe('B');
  });
  it('carries on when the setter leaves mid-round', () => {
    go('A', 'start'); ask(50); go('A', 'leave');
    for (const p of ['B', 'C', 'D']) guess(p, 1);
    expect(room.phase).toBe('reveal');
    go('B', 'openBetting');
    expect(room.game!.rotation.slice(1)).not.toContain('A');
  });
  it('does not wait for a guesser who left or went away', () => {
    go('A', 'start'); ask(50); guess('B', 1); guess('C', 2);
    setConnected(room, 'D', false, t);
    tick(room, t + AWAY_MS); expect(room.phase).toBe('guessing');
    tick(room, t + AWAY_MS + 1); expect(room.phase).toBe('reveal');
    setup(4); go('A', 'start'); ask(50); guess('B', 1); guess('C', 2); go('D', 'leave');
    expect(room.phase).toBe('reveal');
  });
  it('ends when too few are left', () => {
    setup(3); go('A', 'start'); go('B', 'leave'); expect(room.phase).toBe('prepare');
    go('C', 'leave'); expect(room.phase).toBe('final');
  });
  it('lets the host use a house question only when the setter is gone', () => {
    go('A', 'start'); go('A', 'leave');
    expect(room.hostId).toBe('B');
    go('B', 'kick', { playerId: 'C' }); // B sets now and is present
    expect(err(() => houseQuestion(room, 'D', () => house, t))).toBe('HOST_ONLY');
    expect(err(() => houseQuestion(room, 'B', () => house, t))).toBe('SETTER_PRESENT');
    setConnected(room, 'B', false, t);
    houseQuestion(room, 'B', () => house, t);
    expect(room.phase).toBe('guessing');
    expect(room.game!.cur.eligible).toEqual(['D']);
  });
  it('seats a late joiner as a watcher until the rematch', () => {
    go('A', 'start'); join('Z'); ask(50);
    expect(err(() => guess('Z', 1))).toBe('NOT_ELIGIBLE');
    expect(viewFor(room, 'Z', t, false).players.find((p) => p.id === 'Z')!.inGame).toBe(false);
  });
});

describe('a whole game and rematch', () => {
  it('reaches the final board with the right totals, then starts again', () => {
    go('A', 'start');
    for (let i = 0; i < 4; i++) {
      const s = room.game!.cur.setterId;
      ask(100);
      const players = ['A', 'B', 'C', 'D'].filter((p) => p !== s);
      players.forEach((p, k) => guess(p, 100 + k)); // first player is exact
      go(s, 'openBetting');
      players.forEach((p, k) => bet(p, k === 0 ? ['g:100', 'g:100'] : ['g:101']));
      go(s, 'revealAnswer'); go(s, 'next');
    }
    expect(room.phase).toBe('final');
    const table = standings(room);
    expect(table[0]).toMatchObject({ playerId: 'A', total: 12, rank: 1, exactAnswers: 3, winningEstimates: 3, markersWon: 6, markersPlaced: 6, perRound: [0, 4, 4, 4] });
    expect(table[1]).toMatchObject({ playerId: 'B', total: 4, rank: 2 });
    expect(table.slice(2).map((r) => r.rank)).toEqual([3, 3]);
    expect(err(() => go('B', 'rematch'))).toBe('HOST_ONLY');
    join('Z'); go('A', 'rematch');
    expect(room.phase).toBe('lobby');
    go('A', 'settings', { rounds: 6 });
    const v = viewFor(room, 'A', t, false);
    expect(v.history).toHaveLength(1);
    expect(v.players.every((p) => p.score === 0 && !p.ready)).toBe(true);
    go('A', 'start');
    expect(room.game!.playerIds).toContain('Z');
    expect(room.game!.rotation).toHaveLength(6);
  });
});
