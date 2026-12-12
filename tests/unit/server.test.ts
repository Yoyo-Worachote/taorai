import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebSocket from 'ws';
import { chatCompletionsComplete, makeWriter, validateReply, writerFromEnv, type QuestionWriter } from '../../server/ai.ts';
import { createApp, type App, type AppOptions } from '../../server/app.ts';
import type { RoomView } from '../../shared/types.ts';

let app: App, dir: string, port: number, now: number, opt: Partial<AppOptions>;
let clients: Client[] = [];

class Client {
  ws: WebSocket; state: RoomView | null = null; closed: string | null = null; session: { code: string; playerId: string; token: string } | null = null;
  private n = 0; private waiting = new Map<number, (m: { ok: boolean; data?: unknown; error?: string }) => void>();
  constructor(headers: Record<string, string> = {}) {
    this.ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers });
    this.ws.on('message', (d) => {
      const m = JSON.parse(String(d));
      if (m.type === 'state') this.state = m.state;
      else if (m.type === 'closed') this.closed = m.reason;
      else this.waiting.get(m.id)?.(m);
    });
    this.ws.on('error', () => {});
    clients.push(this);
  }
  open() { return new Promise<this>((res, rej) => { this.ws.once('open', () => res(this)); this.ws.once('error', rej); }); }
  req(type: string, payload?: unknown): Promise<{ ok: boolean; data?: never; error?: string }> {
    const id = ++this.n;
    return new Promise((res) => { this.waiting.set(id, res as never); this.ws.send(JSON.stringify({ id, type, payload })); });
  }
  async ok(type: string, payload?: unknown) { const r = await this.req(type, payload); if (!r.ok) throw new Error(`${type}: ${r.error}`); return r.data; }
  async create(name: string, settings = {}) { this.session = (await this.ok('create', { name, settings })) as never; return this; }
  async join(code: string, name: string) { this.session = (await this.ok('join', { code, name })) as never; return this; }
}
const until = (f: () => unknown) => vi.waitFor(() => { if (!f()) throw new Error('not yet'); }, { timeout: 3000, interval: 10 });

async function boot(extra: Partial<AppOptions> = {}) {
  opt = extra;
  app = createApp({ dbPath: join(dir, 'db.sqlite'), distDir: join(dir, 'none'), writer: null, now: () => now, ...extra });
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  port = (app.server.address() as AddressInfo).port;
}
async function party(settings = {}) {
  const a = await (await new Client().open()).create('Ann', { mode: 'custom', rounds: 3, ...settings });
  const b = await (await new Client().open()).join(a.session!.code, 'Ben');
  const c = await (await new Client().open()).join(a.session!.code.toLowerCase(), 'ชาย');
  return [a, b, c];
}
beforeEach(async () => { now = 1_000_000; clients = []; dir = mkdtempSync(join(tmpdir(), 'taorai-')); await boot(); });
afterEach(async () => { for (const c of clients) c.ws.terminate(); await app.close(); rmSync(dir, { recursive: true, force: true }); });

describe('multiplayer over real sockets', () => {
  it('plays a whole game in sync', async () => {
    const ps = await party();
    await ps[0].ok('start');
    for (let r = 0; r < 3; r++) {
      await until(() => ps.every((p) => p.state?.phase === 'prepare' && p.state.round === r));
      const setter = ps.find((p) => p.session!.playerId === p.state!.setterId)!;
      const rest = ps.filter((p) => p !== setter);
      await setter.ok('propose', { question: { text: 'How many?', answer: 10 } });
      await setter.ok('approve');
      await Promise.all(rest.map((p) => p.ok('guess', { value: 10, lock: true }))); // at the same moment
      await setter.ok('openBetting');
      await Promise.all(rest.map((p) => p.ok('bet', { slots: ['g:10', 'low'], lock: true })));
      await setter.ok('revealAnswer');
      await until(() => ps.every((p) => p.state?.phase === 'results'));
      await setter.ok('next');
    }
    await until(() => ps.every((p) => p.state?.phase === 'final'));
    for (const p of ps) expect(p.state!.standings!.map((s) => s.total)).toEqual([6, 6, 6]);
    expect(new Set(ps.map((p) => p.state!.rev)).size).toBe(1);
  });

  it('counts a double click once', async () => {
    const [a, b, c] = await party();
    await a.ok('start'); await a.ok('propose', { question: { text: 'How many?', answer: 1 } }); await a.ok('approve');
    const two = await Promise.all([b.req('guess', { value: 1, lock: true }), b.req('guess', { value: 2, lock: true })]);
    expect(two.map((x) => x.ok)).toEqual([true, false]);
    await c.ok('guess', { value: 1, lock: true }); await a.ok('endPhase').catch(() => {}); await a.ok('openBetting');
    await b.ok('bet', { slots: [], lock: true }); await c.ok('bet', { slots: [], lock: true }); await a.ok('revealAnswer');
    expect((await Promise.all([a.req('next'), a.req('next')])).map((x) => x.ok)).toEqual([true, false]);
    await until(() => a.state?.round === 1);
  });

  it('reconnects to the same seat with private state intact', async () => {
    const [a, b] = await party();
    await a.ok('start'); await a.ok('propose', { question: { text: 'How many?', answer: 77777 } }); await a.ok('approve');
    await b.ok('guess', { value: 5, lock: true });
    b.ws.terminate();
    await until(() => a.state?.players[1].connected === false);
    const again = await new Client().open();
    await again.ok('resume', b.session);
    await until(() => again.state);
    expect(again.state).toMatchObject({ you: b.session!.playerId, phase: 'guessing', myGuess: 5, secret: null });
    expect(JSON.stringify(again.state)).not.toContain('77777');
    await until(() => a.state?.players[1].connected === true);
  });

  it('keeps a player online while another of their tabs is open', async () => {
    const [a, b] = await party();
    const tab2 = await new Client().open(); await tab2.ok('resume', b.session);
    b.ws.terminate(); await new Promise((r) => setTimeout(r, 100));
    expect(a.state!.players[1].connected).toBe(true);
    tab2.ws.terminate(); await until(() => a.state!.players[1].connected === false);
  });

  it('hands the host role over', async () => {
    const [a, b] = await party();
    a.ws.terminate(); await until(() => b.state?.players[0].connected === false);
    now += 31_000; app.hub.tickAll();
    await until(() => b.state?.players[1].isHost);
  });

  it('survives a server restart', async () => {
    const [a, b] = await party();
    await a.ok('start'); await a.ok('propose', { question: { text: 'How many?', answer: 1 } }); await a.ok('approve'); await b.ok('guess', { value: 42, lock: true });
    await app.close(); await boot();
    const again = await new Client().open(); await again.ok('resume', b.session);
    await until(() => again.state);
    expect(again.state).toMatchObject({ phase: 'guessing', myGuess: 42 });
  });

  it('removes a kicked player at once', async () => {
    const [a, b] = await party();
    await a.ok('kick', { playerId: b.session!.playerId });
    await until(() => b.closed === 'removed');
    expect((await b.req('ready', { ready: true })).error).toBe('NOT_IN_ROOM');
    expect((await b.req('resume', b.session)).error).toBe('SESSION_INVALID');
  });

  it('expires empty and idle rooms, from disk too', async () => {
    const ps = await party();
    for (const p of ps) p.ws.terminate();
    await until(() => [...app.hub.rooms.values()][0].players.every((p) => !p.connected));
    now += 2 * 3600_000 + 1; app.hub.tickAll();
    expect(app.hub.rooms.size).toBe(0);
    const [a] = await party();
    now += 12 * 3600_000 + 1; app.hub.tickAll();
    await until(() => a.closed === 'expired');
    await app.close(); await boot(); expect(app.hub.rooms.size).toBe(0);
  });
});

describe('security', () => {
  it('refuses strangers, stolen seats and unknown rooms', async () => {
    const [a, b] = await party();
    const x = await new Client().open();
    expect((await x.req('start')).error).toBe('NOT_IN_ROOM');
    expect((await x.req('join', { code: 'ZZZZZ', name: 'X' })).error).toBe('ROOM_NOT_FOUND');
    expect((await x.req('join', { code: a.session!.code, name: 'ann' })).error).toBe('NAME_TAKEN');
    for (const token of ['', 'x', a.session!.token, null]) expect((await x.req('resume', { ...b.session, token })).error).toBe('SESSION_INVALID');
    expect((await b.req('start')).error).toBe('HOST_ONLY');
    expect(a.state!.phase).toBe('lobby');
  });

  it('shrugs off malformed and hostile messages', async () => {
    const [a] = await party();
    for (const raw of ['', '{', 'null', '[]', '5', '{"id":"x"}', '{"id":1,"type":"__proto__"}', '{"id":1,"type":"kick","payload":{"playerId":"constructor"}}', '{"id":1,"type":"settings","payload":{"__proto__":{"x":1}}}']) a.ws.send(raw);
    expect((await a.req('ready', { ready: true })).ok).toBe(true);
    expect(({} as { x?: number }).x).toBeUndefined();
  });

  it('cuts off oversized messages and slows down floods', async () => {
    const [a, b] = await party();
    const results = await Promise.all(Array.from({ length: 60 }, () => a.req('ping')));
    expect(results.some((r) => r.error === 'TOO_FAST')).toBe(true);
    b.ws.send('x'.repeat(20_000));
    await until(() => b.ws.readyState === WebSocket.CLOSED);
  });

  it('limits room-code guessing per address', async () => {
    const x = await new Client().open();
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) { now += 100; seen.add((await x.req('join', { code: 'ZZZZZ', name: 'X' })).error!); }
    expect(seen).toContain('TOO_FAST');
  });

  it('rejects sockets from other sites and other paths', async () => {
    await expect(new Client({ origin: 'https://evil.example' }).open()).rejects.toThrow('403');
    await new Client({ origin: `http://127.0.0.1:${port}` }).open();
  });

  it('sends security headers and never walks the disk', async () => {
    const base = `http://127.0.0.1:${port}`;
    const r = await fetch(`${base}/healthz`);
    expect(r.headers.get('content-security-policy')).toContain("default-src 'self'");
    for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/package.json', '/api/x']) expect((await fetch(base + p)).status).toBe(404);
  });
});

describe('question library API', () => {
  const key = 'k'.repeat(43), other = 'o'.repeat(43);
  const call = (method: string, path = '', body?: unknown, k: string | null = key) =>
    fetch(`http://127.0.0.1:${port}/api/library${path}`, { method, headers: k ? { authorization: `Bearer ${k}` } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
  const q = { text: 'How many cats?', answer: 3, tags: ['pets'] };

  it('creates, lists, edits and deletes, privately', async () => {
    const made = (await (await call('POST', '', { questions: [q] })).json()).questions[0];
    expect(made).toMatchObject({ ...q, createdAt: expect.any(Number) });
    expect((await (await call('GET', '', undefined, other)).json()).questions).toEqual([]);
    expect((await call('PUT', `/${made.id}`, { ...q, answer: 9 }, other)).status).toBe(404);
    expect((await call('DELETE', `/${made.id}`, undefined, other)).status).toBe(404);
    expect((await call('PUT', `/${made.id}`, { ...q, answer: 9 })).status).toBe(200);
    expect((await (await call('GET')).json()).questions[0].answer).toBe(9);
    expect((await call('DELETE', `/${made.id}`)).status).toBe(200);
    expect((await (await call('GET')).json()).questions).toEqual([]);
  });
  it('validates', async () => {
    expect((await call('GET', '', undefined, null)).status).toBe(401);
    expect((await call('GET', '', undefined, 'short')).status).toBe(401);
    expect((await call('POST', '', { questions: [{ text: 'x' }] })).status).toBe(400);
    expect((await call('POST', '', 'hi')).status).toBe(400);
    expect((await call('POST', '', { questions: [q], pad: 'x'.repeat(1_100_000) })).status).toBe(413);
    expect((await call('PATCH')).status).toBe(405);
  });
  it('stops at the limit', async () => {
    await call('POST', '', { questions: Array(500).fill(q) });
    expect((await (await call('POST', '', { questions: [q] })).json()).questions).toEqual([]);
  });
});

describe('AI questions', () => {
  const good = { question: 'How tall is it?', answer: 12.5, unit: 'm', explanation: 'x', source: 'y', integer_only: false, unambiguous: true, confidence: 'high' };
  const reply = (o: object) => JSON.stringify({ ...good, ...o });
  const withWriter = async (writer: QuestionWriter, extra = {}) => { await app.close(); await boot({ writer, ...extra }); const ps = await party({ mode: 'ai' }); await ps[0].ok('start'); return ps; };

  it('checks every reply', () => {
    expect(validateReply('```json\n' + reply({}) + '\n```', 'food', 'easy', [])).toMatchObject({ answer: 12.5, origin: 'ai', category: 'food' });
    for (const bad of [{ unambiguous: false }, { confidence: 'low' }, { answer: '12' }, { answer: null }, { question: '' }, { question: 'Is it 12.5 m?' }, { integer_only: true }]) expect(() => validateReply(reply(bad), 'food', 'easy', [])).toThrow();
    expect(() => validateReply(reply({}), 'food', 'easy', ['how tall is it'])).toThrow('repeated');
    expect(() => validateReply('sorry', 'food', 'easy', [])).toThrow();
  });
  it('retries once, then gives up', async () => {
    const complete = vi.fn().mockResolvedValueOnce('junk').mockResolvedValueOnce(reply({}));
    const req = { category: 'food', difficulty: 'easy', language: 'th', avoid: ['old one'] } as const;
    expect((await makeWriter('t', complete).write({ ...req, avoid: [...req.avoid] })).origin).toBe('ai');
    expect(complete.mock.calls[0][1]).toMatch(/food[\s\S]*Thai[\s\S]*old one/);
    complete.mockRejectedValue(new Error('down'));
    await expect(makeWriter('t', complete).write({ ...req, avoid: [] })).rejects.toThrow('down');
  });
  it('reaches a chat-completions server and reports HTTP errors', async () => {
    let status = 200, seen = '';
    const fake = createServer((rq, rs) => { seen = `${rq.url} ${rq.headers.authorization}`; rs.writeHead(status); rs.end(JSON.stringify({ choices: [{ message: { content: 'hi' } }] })); });
    await new Promise<void>((r) => fake.listen(0, r));
    const c = chatCompletionsComplete(`http://127.0.0.1:${(fake.address() as AddressInfo).port}/v1/`, 'K', 'm');
    expect(await c('s', 'u')).toBe('hi'); expect(seen).toBe('/v1/chat/completions Bearer K');
    status = 500; await expect(c('s', 'u')).rejects.toThrow('HTTP 500');
    fake.close();
  });
  it('sends a structured, fallback-enabled request to Anthropic and reads the reply (local stub, no real key)', async () => {
    const seen: { url: string; key: string; beta: string; body: Record<string, unknown> }[] = [];
    let answer: object = { stop_reason: 'end_turn', content: [{ type: 'text', text: reply({}) }] };
    const fake = createServer((rq, rs) => {
      let raw = '';
      rq.on('data', (c) => { raw += c; });
      rq.on('end', () => {
        seen.push({ url: rq.url ?? '', key: String(rq.headers.authorization), beta: String(rq.headers['anthropic-beta'] ?? ''), body: JSON.parse(raw) });
        rs.writeHead(200, { 'content-type': 'application/json' });
        rs.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'm', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, ...answer }));
      });
    });
    await new Promise<void>((r) => fake.listen(0, r));
    const base = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
    const req = { category: 'food', difficulty: 'easy', language: 'en', avoid: [] } as const;
    const q = await writerFromEnv({ ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: base })!.write({ ...req, avoid: [] });
    expect(q).toMatchObject({ answer: 12.5, unit: 'm', origin: 'ai' });
    expect(seen[0].url).toMatch(/^\/v1\/messages/);
    expect(seen[0].key).toBe('Bearer test-key');
    expect(seen[0].beta).toContain('server-side-fallback-2026-07-01');
    expect(seen[0].body).toMatchObject({ model: 'claude-opus-5-5', fallbacks: 'default', output_config: { effort: 'low', format: { type: 'json_schema' } } });
    expect(seen[0].body).not.toHaveProperty('thinking');
    // A model without server-side fallbacks gets none; a refusal is an error (the hub then uses the bank).
    answer = { stop_reason: 'refusal', content: [] };
    await expect(writerFromEnv({ ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: base, AI_MODEL: 'claude-haiku-5-5' })!.write({ ...req, avoid: [] })).rejects.toThrow('refusal');
    expect(seen.at(-1)!.body).not.toHaveProperty('fallbacks');
    expect(seen.at(-1)!.beta).toBe('');
    fake.close();
  });
  it('is off without configuration', () => {
    expect(writerFromEnv({})).toBeNull();
    expect(writerFromEnv({ ANTHROPIC_API_KEY: 'k' })!.name).toContain('anthropic');
    expect(writerFromEnv({ AI_BASE_URL: 'http://x', AI_MODEL: 'm' })!.name).toBe('chat:m');
  });

  it('shows the new question to the setter only, and can regenerate', async () => {
    let n = 0;
    const [a, b] = await withWriter(makeWriter('t', async () => reply({ question: `Number ${++n}?`, answer: 4242.5 })));
    await a.ok('generate', { category: 'food', difficulty: 'hard' });
    await until(() => a.state?.secret);
    expect(a.state!.secret).toMatchObject({ text: 'Number 1?', origin: 'ai', category: 'food', difficulty: 'hard' });
    await a.ok('generate'); await until(() => a.state?.secret?.text === 'Number 2?');
    expect(JSON.stringify(b.state)).not.toMatch(/4242|Number/);
    expect((await b.req('generate')).error).toBe('SETTER_ONLY');
    await a.ok('approve'); await until(() => b.state?.question);
    expect(b.state!.question).toMatchObject({ text: 'Number 2?', origin: 'ai' });
  });
  it('falls back to the bank, labelled, when the provider fails or the quota is spent', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let [a] = await withWriter(makeWriter('t', async () => { throw new Error('down'); }));
    await a.ok('generate'); await until(() => a.state?.secret);
    expect(a.state!.secret).toMatchObject({ origin: 'bank', fallbackReason: 'unavailable' });
    [a] = await withWriter(makeWriter('t', async () => reply({})), { aiDailyLimit: 1 });
    await a.ok('generate'); await until(() => a.state?.secret?.origin === 'ai');
    await a.ok('generate'); await until(() => a.state?.secret?.origin === 'bank');
  });
  it('uses the bank in the room language when no AI is set up', async () => {
    expect(opt.writer).toBeUndefined();
    const ps = await party({ mode: 'ai', language: 'th' }); await ps[0].ok('start'); await ps[0].ok('generate');
    await until(() => ps[0].state?.secret);
    expect(ps[0].state!.secret).toMatchObject({ origin: 'bank', fallbackReason: 'not_configured', text: expect.stringMatching(/[ก-๙]/) });
  });
  it('drops a slow answer when the round has moved on', async () => {
    let release: (s: string) => void = () => {};
    const [a, b, c] = await withWriter(makeWriter('t', () => new Promise<string>((r) => { release = r; })), {});
    await a.ok('generate'); await a.ok('leave'); release(reply({}));
    await new Promise((r) => setTimeout(r, 50));
    expect(b.state!.setterId).toBe(b.session!.playerId);
    expect(b.state).toMatchObject({ secret: null, generating: false });
    expect(c.state!.phase).toBe('prepare');
  });
});
