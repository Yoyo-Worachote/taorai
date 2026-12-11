import { CATEGORIES, DIFFICULTIES, type Category, type Difficulty, type LibraryQuestion, type Question } from './types.ts';
import { cleanNumber, parseNumber } from './numbers.ts';

export const LIMITS = { text: 300, unit: 40, explanation: 600, source: 300, tag: 30, tags: 8 };

const str = (v: unknown, max: number): string =>
  // eslint-disable-next-line no-control-regex
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f‪-‮⁦-⁩]/g, '').trim().slice(0, max) : '';

export const asCategory = (v: unknown): Category | null => (CATEGORIES as readonly unknown[]).includes(v) ? (v as Category) : null;
export const asDifficulty = (v: unknown): Difficulty | null => (DIFFICULTIES as readonly unknown[]).includes(v) ? (v as Difficulty) : null;

/** Validate untrusted question input. Returns an error code instead of throwing. */
export function cleanQuestion(raw: unknown): { ok: true; question: Question } | { ok: false; error: 'QUESTION_TEXT' | 'QUESTION_ANSWER' } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const text = str(r.text, LIMITS.text);
  if (text.length < 3) return { ok: false, error: 'QUESTION_TEXT' };
  const answer = typeof r.answer === 'string' ? parseNumber(r.answer) : cleanNumber(r.answer);
  const integerOnly = r.integerOnly === true || r.integerOnly === 'true';
  if (answer === null || (integerOnly && !Number.isInteger(answer))) return { ok: false, error: 'QUESTION_ANSWER' };
  return {
    ok: true,
    question: {
      text, answer, integerOnly,
      unit: str(r.unit, LIMITS.unit),
      category: asCategory(r.category),
      difficulty: asDifficulty(r.difficulty),
      explanation: str(r.explanation, LIMITS.explanation),
      source: str(r.source, LIMITS.source),
    },
  };
}

export function cleanTags(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[;|]/) : [];
  return [...new Set(list.map((t) => str(t, LIMITS.tag)).filter(Boolean))].slice(0, LIMITS.tags);
}

// ---- CSV / JSON -------------------------------------------------------------

const COLUMNS = ['question', 'answer', 'unit', 'category', 'difficulty', 'explanation', 'source', 'tags', 'integerOnly', 'createdAt'] as const;

function csvCell(v: string, guard: boolean): string {
  // A leading = + - @ could run as a formula in a spreadsheet, so quote it out.
  const safe = guard && /^[=+\-@\t]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(list: LibraryQuestion[]): string {
  const rows = list.map((q) =>
    [q.text, String(q.answer), q.unit, q.category ?? '', q.difficulty ?? '', q.explanation, q.source, q.tags.join(';'), q.integerOnly ? 'true' : '', new Date(q.createdAt).toISOString()]
      .map((c, i) => csvCell(c, i !== 1)).join(','));
  return '\ufeff' + [COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}

export function parseCsvRows(input: string): string[][] {
  const s = input.replace(/^\ufeff/, '');
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export interface ImportResult { questions: (Question & { tags: string[] })[]; rejected: number }

function collect(rows: unknown[]): ImportResult {
  const questions: ImportResult['questions'] = [];
  let rejected = 0;
  for (const raw of rows) {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const res = cleanQuestion({ ...r, text: r.text ?? r.question });
    if (res.ok) questions.push({ ...res.question, tags: cleanTags(r.tags) });
    else rejected++;
  }
  return { questions, rejected };
}

/** Parse an import file. Throws on malformed JSON; bad rows are only counted. */
export function parseImport(content: string, kind: 'csv' | 'json'): ImportResult {
  if (kind === 'json') {
    const data: unknown = JSON.parse(content.replace(/^\ufeff/, ''));
    const list = Array.isArray(data) ? data : (data as { questions?: unknown })?.questions;
    if (!Array.isArray(list)) throw new Error('not a list');
    return collect(list);
  }
  const [head, ...rows] = parseCsvRows(content);
  if (!head) return { questions: [], rejected: 0 };
  const keys = head.map((h) => h.trim().toLowerCase());
  if (!keys.includes('question') && !keys.includes('text')) throw new Error('missing question column');
  return collect(rows.map((cells) => {
    const o: Record<string, unknown> = {};
    keys.forEach((k, i) => { o[k === 'integeronly' ? 'integerOnly' : k] = (cells[i] ?? '').replace(/^'(?=[=+\-@\t])/, ''); });
    return o;
  }));
}

export const toJson = (list: LibraryQuestion[]): string => JSON.stringify({ questions: list.map((q) => ({ ...q, id: undefined, createdAt: new Date(q.createdAt).toISOString() })) }, null, 2);
