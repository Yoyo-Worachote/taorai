/** HTTP + WebSocket server: static client, question library API, and the game socket. */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import { cleanQuestion, cleanTags } from '../shared/questions.ts';
import { Db, LIBRARY_MAX } from './db.ts';
import { Hub, sha256, type HubOptions } from './hub.ts';
import { Limiter } from './limits.ts';

export interface AppOptions extends Omit<HubOptions, 'db'> {
  dbPath: string;
  distDir: string;
  allowedOrigins?: string[];
  /** Read the client address from X-Forwarded-For. Only behind a proxy you trust. */
  trustProxy?: boolean;
}
export interface App { server: Server; hub: Hub; close(): Promise<void> }

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const BODY_MAX = 1024 * 1024;

class HttpError extends Error {
  status: number;
  constructor(status: number, code: string) { super(code); this.status = status; }
}

export function createApp(opt: AppOptions): App {
  const db = new Db(opt.dbPath);
  const hub = new Hub({ ...opt, db });
  const apiLimit = new Limiter(60, 2);
  // Serve only files that existed at start-up, so a request can never walk the disk.
  const files = new Set(existsSync(opt.distDir)
    ? readdirSync(opt.distDir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
        .map((f) => '/' + relative(opt.distDir, join(f.parentPath, f.name)).split(sep).join('/'))
    : []);

  const clientIp = (req: IncomingMessage): string => {
    const fwd = req.headers['x-forwarded-for'];
    if (opt.trustProxy && typeof fwd === 'string') return fwd.split(',').at(-1)!.trim();
    return req.socket.remoteAddress ?? '?';
  };

  const server = createServer((req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    route(req, res).catch((e: unknown) => {
      if (!(e instanceof HttpError)) console.error('http error:', e);
      if (res.headersSent) { res.end(); return; }
      json(res, e instanceof HttpError ? e.status : 500, { error: e instanceof HttpError ? e.message : 'SERVER_ERROR' });
    });
  });

  async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const path = pathOf(req);
    if (path === '/healthz') return json(res, 200, { ok: true, rooms: hub.rooms.size });
    if (path === '/api/library' || path.startsWith('/api/library/')) return library(req, res, path);
    if (path.startsWith('/api/')) throw new HttpError(404, 'NOT_FOUND');
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'METHOD');
    const file = files.has(path) ? path : extname(path) ? null : '/index.html';
    if (!file || !files.has(file)) throw new HttpError(404, files.size ? 'NOT_FOUND' : 'CLIENT_NOT_BUILT');
    const body = await readFile(join(opt.distDir, file));
    res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream');
    res.setHeader('Cache-Control', file.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  /** Private to whoever holds the key; the key lives in that person's browser and only its hash is stored. */
  async function library(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
    const now = Date.now();
    if (!apiLimit.take(clientIp(req), now)) throw new HttpError(429, 'TOO_FAST');
    res.setHeader('Cache-Control', 'no-store');
    const key = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(req.headers.authorization ?? '')?.[1];
    if (!key) throw new HttpError(401, 'UNAUTHORIZED');
    const owner = sha256(key);
    const id = path.slice('/api/library/'.length);
    const parse = (raw: unknown) => {
      const r = cleanQuestion(raw);
      if (!r.ok) throw new HttpError(400, r.error);
      return { ...r.question, tags: cleanTags((raw as { tags?: unknown }).tags) };
    };
    if (!id && req.method === 'GET') return json(res, 200, { questions: db.listQuestions(owner) });
    if (!id && req.method === 'POST') {
      const body = await readJson(req);
      const list = (body as { questions?: unknown } | null)?.questions;
      if (!Array.isArray(list) || list.length > LIBRARY_MAX) throw new HttpError(400, 'BAD_REQUEST');
      return json(res, 201, { questions: db.addQuestions(owner, list.map(parse), now) });
    }
    if (id && req.method === 'PUT') {
      const ok = db.updateQuestion(owner, id, parse(await readJson(req)));
      if (!ok) throw new HttpError(404, 'NOT_FOUND');
      return json(res, 200, {});
    }
    if (id && req.method === 'DELETE') {
      if (!db.deleteQuestion(owner, id)) throw new HttpError(404, 'NOT_FOUND');
      return json(res, 200, {});
    }
    throw new HttpError(405, 'METHOD');
  }

  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
  const alive = new WeakSet<WebSocket>();
  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    let ok = false;
    try { ok = pathOf(req) === '/ws' && originOk(req); } catch { /* malformed URL */ }
    if (!ok) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const ip = clientIp(req);
      alive.add(ws);
      ws.on('pong', () => alive.add(ws));
      ws.on('message', (data) => hub.handle(ws, ip, String(data)));
      ws.on('close', () => hub.disconnect(ws));
      ws.on('error', () => ws.terminate());
    });
  });

  function originOk(req: IncomingMessage): boolean {
    const { origin, host } = req.headers;
    if (!origin) return true; // not a browser
    if (opt.allowedOrigins?.includes(origin)) return true;
    try { return new URL(origin).host === host; } catch { return false; }
  }

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.has(ws)) { ws.terminate(); continue; }
      alive.delete(ws);
      ws.ping();
    }
    apiLimit.sweep(Date.now());
  }, 25_000);

  return {
    server, hub,
    async close() {
      clearInterval(heartbeat);
      hub.close();
      for (const ws of wss.clients) ws.terminate();
      await new Promise<void>((done) => { server.close(() => done()); server.closeAllConnections(); });
      db.close();
    },
  };
}

const pathOf = (req: IncomingMessage): string => {
  try { return new URL(req.url ?? '/', 'http://x').pathname; } catch { throw new HttpError(400, 'BAD_REQUEST'); }
};

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > BODY_MAX) throw new HttpError(413, 'TOO_LARGE');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400, 'BAD_REQUEST'); }
}
