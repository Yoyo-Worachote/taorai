import { join } from 'node:path';
import { createApp } from './app.ts';
import { writerFromEnv } from './ai.ts';

const env = process.env;
const root = join(import.meta.dirname, '..');
const num = (v: string | undefined, d: number): number => (v && Number(v) > 0 ? Number(v) : d);
const port = num(env.PORT, 8787);
const host = env.HOST || '127.0.0.1';
const writer = writerFromEnv(env);

const app = createApp({
  dbPath: env.DB_PATH || join(root, 'data', 'taorai.db'),
  distDir: join(root, 'dist'),
  writer,
  allowedOrigins: (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: env.TRUST_PROXY === '1',
  emptyRoomMs: num(env.ROOM_EMPTY_MINUTES, 120) * 60_000,
  idleRoomMs: num(env.ROOM_IDLE_HOURS, 12) * 3600_000,
  aiDailyLimit: num(env.AI_DAILY_LIMIT, 300),
});

app.server.listen(port, host, () => {
  console.log(`Taorai is running at http://localhost:${port}  (AI questions: ${writer ? writer.name : 'off - using the built-in question bank'})`);
});

let closing = false;
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    if (closing) return;
    closing = true;
    void app.close().then(() => process.exit(0));
  });
}
