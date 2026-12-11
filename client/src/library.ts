import type { LibraryQuestion, Question } from '../../shared/types.ts';
import { NetError } from './net.ts';

/** Whoever holds this key can read the library, so it never leaves this browser except to our own server. */
function key(): string {
  let k = localStorage.getItem('taorai.library');
  if (!k) {
    k = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('taorai.library', k);
  }
  return k;
}

async function call<R>(method: string, path = '', body?: unknown): Promise<R> {
  let res: Response;
  try {
    res = await fetch(`/api/library${path}`, { method, headers: { authorization: `Bearer ${key()}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new NetError('OFFLINE'); }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new NetError(data.error ?? 'OTHER');
  return data as R;
}

export type Draft = Question & { tags: string[] };
export const listQuestions = async (): Promise<LibraryQuestion[]> => (await call<{ questions: LibraryQuestion[] }>('GET')).questions;
export async function addQuestions(questions: Draft[]): Promise<number> {
  const stored = (await call<{ questions: unknown[] }>('POST', '', { questions })).questions.length;
  if (questions.length > 0 && stored === 0) throw new NetError('LIMIT');
  return stored;
}
export const updateQuestion = (id: string, q: Draft): Promise<unknown> => call('PUT', `/${id}`, q);
export const deleteQuestion = (id: string): Promise<unknown> => call('DELETE', `/${id}`);
