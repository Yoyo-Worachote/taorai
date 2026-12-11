import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type { LibraryQuestion, Question } from '../shared/types.ts';
import type { Room } from './room.ts';

export const LIBRARY_MAX = 500;
/** Everyone's questions together, so strangers cannot fill the disk. */
export const LIBRARY_TOTAL_MAX = 100_000;
type NewQuestion = Question & { tags: string[] };

export class Db {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS library (id TEXT PRIMARY KEY, owner TEXT NOT NULL, json TEXT NOT NULL, created_at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS library_owner ON library (owner, created_at);
    `);
  }
  loadRooms(): Room[] {
    return this.db.prepare('SELECT json FROM rooms').all().map((r) => JSON.parse(String(r.json)) as Room);
  }
  saveRoom(room: Room, now: number): void {
    this.db.prepare('INSERT INTO rooms VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at')
      .run(room.code, JSON.stringify(room), now);
  }
  deleteRoom(code: string): void { this.db.prepare('DELETE FROM rooms WHERE code = ?').run(code); }

  listQuestions(owner: string): LibraryQuestion[] {
    return this.db.prepare('SELECT id, json, created_at FROM library WHERE owner = ? ORDER BY created_at DESC, rowid DESC').all(owner)
      .map((r) => ({ ...(JSON.parse(String(r.json)) as NewQuestion), id: String(r.id), createdAt: Number(r.created_at) }));
  }
  /** Adds as many as the owner's limit allows and returns the ones stored. */
  addQuestions(owner: string, list: NewQuestion[], now: number): LibraryQuestion[] {
    const have = Number(this.db.prepare('SELECT count(*) AS n FROM library WHERE owner = ?').get(owner)!.n);
    const total = Number(this.db.prepare('SELECT count(*) AS n FROM library').get()!.n);
    const add = this.db.prepare('INSERT INTO library VALUES (?, ?, ?, ?)');
    const stored: LibraryQuestion[] = [];
    this.db.exec('BEGIN');
    try {
      for (const q of list.slice(0, Math.max(0, Math.min(LIBRARY_MAX - have, LIBRARY_TOTAL_MAX - total)))) {
        const id = randomUUID();
        add.run(id, owner, JSON.stringify(q), now);
        stored.push({ ...q, id, createdAt: now });
      }
      this.db.exec('COMMIT');
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
    return stored;
  }
  updateQuestion(owner: string, id: string, q: NewQuestion): boolean {
    return Number(this.db.prepare('UPDATE library SET json = ? WHERE id = ? AND owner = ?').run(JSON.stringify(q), id, owner).changes) > 0;
  }
  deleteQuestion(owner: string, id: string): boolean {
    return Number(this.db.prepare('DELETE FROM library WHERE id = ? AND owner = ?').run(id, owner).changes) > 0;
  }
  close(): void { this.db.close(); }
}
