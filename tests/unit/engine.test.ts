import { describe, expect, it } from 'vitest';
import { buildRotation, buildSlots, findWinningSlot, rankByScore, redealRotation, scoreRound } from '../../shared/engine.ts';
import { cleanNumber, formatNumber, parseNumber } from '../../shared/numbers.ts';
import { cleanQuestion, parseCsvRows, parseImport, toCsv, toJson } from '../../shared/questions.ts';
import { BANK, drawFromBank } from '../../server/bank.ts';
import { CATEGORIES, DIFFICULTIES, type LibraryQuestion } from '../../shared/types.ts';

describe('setter rotation', () => {
  it('follows the example in the spec', () => {
    expect(buildRotation(['A', 'B', 'C', 'D'], 8)).toEqual(['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D']);
  });
  it.each([3, 4, 5, 7, 10])('is fair for %i players and any round count', (n) => {
    const ids = Array.from({ length: n }, (_, i) => `p${i}`);
    for (let rounds = 1; rounds <= 50; rounds++) {
      const r = buildRotation(ids, rounds);
      const counts = ids.map((id) => r.filter((x) => x === id).length);
      expect(r).toHaveLength(rounds);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });
  it('re-deals fairly after someone leaves, keeping the past', () => {
    const r = redealRotation(['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], 2, ['A', 'C', 'D']);
    expect(r).toEqual(['A', 'B', 'C', 'D', 'A', 'C', 'D', 'A']);
  });
});

describe('slots', () => {
  it('sorts numerically, merges duplicates, always has ALL TOO HIGH', () => {
    const s = buildSlots({ a: 100, b: 25, c: 9, d: 25, e: -3.5 });
    expect(s.map((x) => [x.id, x.value, x.playerIds])).toEqual([
      ['low', null, []], ['g:-3.5', -3.5, ['e']], ['g:9', 9, ['c']], ['g:25', 25, ['b', 'd']], ['g:100', 100, ['a']],
    ]);
  });
  it('has only ALL TOO HIGH when nobody guessed', () => expect(buildSlots({})).toHaveLength(1));
});

describe('winning slot: closest without going over', () => {
  const s = buildSlots({ a: 10, b: 25, c: 40, d: 55, e: 75 });
  it.each([[50, 'g:40'], [40, 'g:40'], [39.99, 'g:25'], [1000, 'g:75'], [10, 'g:10'], [9.99, 'low'], [-5, 'low']])('answer %d -> %s', (answer, want) => {
    expect(findWinningSlot(s, answer)).toBe(want);
  });
  it('handles negatives', () => expect(findWinningSlot(buildSlots({ a: -10, b: -3 }), -5)).toBe('g:-10'));
  it('is void with no estimates', () => expect(findWinningSlot(buildSlots({}), 5)).toBeNull());
});

describe('scoring', () => {
  it('matches the worked example in the spec', () => {
    const s = buildSlots({ A: 25, B: 40, C: 40, D: 55, E: 50 });
    const win = findWinningSlot(s, 50);
    expect(win).toBe('g:50');
    const r = scoreRound(s, { A: ['g:50', 'g:50'], B: ['g:40', 'g:50'], C: ['g:40'], E: ['g:50', 'low'] }, win, 50, ['A', 'B', 'C', 'D', 'E']);
    expect(r.E).toMatchObject({ ownerBonus: 1, exactBonus: 1, betPoints: 1, total: 3 });
    expect(r.A).toMatchObject({ ownerBonus: 0, betPoints: 2, total: 2 });
    expect(r.B).toMatchObject({ ownerBonus: 0, betPoints: 1, total: 1 });
    expect(r.C.total).toBe(0);
    expect(r.D.total).toBe(0);
  });
  it('gives every owner of a merged winning slot the bonus', () => {
    const s = buildSlots({ A: 40, B: 40, C: 60 });
    const r = scoreRound(s, {}, findWinningSlot(s, 50), 50, ['A', 'B', 'C']);
    expect([r.A.total, r.B.total, r.C.total]).toEqual([1, 1, 0]);
    expect(r.A.exactBonus).toBe(0);
  });
  it('ALL TOO HIGH pays markers only', () => {
    const s = buildSlots({ A: 60, B: 70 });
    const r = scoreRound(s, { A: ['low', 'low'], B: ['g:60', 'low'] }, findWinningSlot(s, 50), 50, ['A', 'B']);
    expect(r.A).toMatchObject({ betPoints: 2, ownerBonus: 0, exactBonus: 0, total: 2 });
    expect(r.B.total).toBe(1);
  });
  it('a void round pays nothing', () => expect(scoreRound(buildSlots({}), { A: ['low'] }, null, 5, ['A']).A.total).toBe(0));
  it('shares ranks on ties', () => expect(rankByScore([{ total: 1 }, { total: 5 }, { total: 5 }]).map((r) => r.rank)).toEqual([1, 1, 3]));
});

describe('numbers', () => {
  it.each([['1,234.5', 1234.5], [' -3 ', -3], ['๑๒๓', 123], ['.5', 0.5], ['−7', -7], ['1234567', 1234567], ['-0', 0]])('parses %s', (s, n) => expect(parseNumber(s)).toBe(n));
  it.each(['', 'abc', '1,5', '12,34', '1e5', 'Infinity', 'NaN', '0x10', '--1', '9999999999999999', '1.2.3'])('rejects %s', (s) => expect(parseNumber(s)).toBeNull());
  it('rejects non-finite values', () => { for (const v of [NaN, Infinity, '5', null, {}]) expect(cleanNumber(v)).toBeNull(); });
  it('formats years without grouping', () => {
    expect(formatNumber(1969, 'year (CE)')).toBe('1969');
    expect(formatNumber(1969, 'years')).toBe('1,969');
    expect(formatNumber(1782, 'ค.ศ.')).toBe('1782');
    expect(formatNumber(-459.67)).toBe('-459.67');
  });
});

describe('questions', () => {
  it('validates', () => {
    expect(cleanQuestion({ text: 'ok?', answer: '1,200' })).toMatchObject({ ok: true, question: { answer: 1200, category: null } });
    expect(cleanQuestion({ text: '', answer: 1 })).toMatchObject({ ok: false, error: 'QUESTION_TEXT' });
    expect(cleanQuestion({ text: 'how many', answer: 'lots' })).toMatchObject({ ok: false, error: 'QUESTION_ANSWER' });
    expect(cleanQuestion({ text: 'how many', answer: 1.5, integerOnly: true }).ok).toBe(false);
    expect(cleanQuestion(null).ok).toBe(false);
  });
  const q: LibraryQuestion = { id: 'x', text: 'A "quoted", tricky\nquestion?', answer: -2.5, unit: 'ม.', category: 'science', difficulty: 'hard', explanation: '=HYPERLINK("x")', source: '', integerOnly: false, tags: ['a', 'b'], createdAt: 0 };
  it.each(['csv', 'json'] as const)('round-trips %s', (kind) => {
    const { questions, rejected } = parseImport(kind === 'csv' ? toCsv([q]) : toJson([q]), kind);
    expect(rejected).toBe(0);
    const { id: _i, createdAt: _c, ...rest } = q;
    expect(questions).toEqual([rest]);
  });
  it('neutralises spreadsheet formulas in CSV', () => expect(parseCsvRows(toCsv([q]))[1][5]).toBe('\'=HYPERLINK("x")'));
  it('counts bad rows and rejects nonsense files', () => {
    expect(parseImport('question,answer\ngood one,5\nbad,xx\n', 'csv')).toMatchObject({ rejected: 1 });
    expect(() => parseImport('{', 'json')).toThrow();
    expect(() => parseImport('a,b\n1,2', 'csv')).toThrow();
  });
});

describe('fallback bank', () => {
  it('covers every category and difficulty in both languages with clean data', () => {
    for (const c of CATEGORIES) for (const d of DIFFICULTIES) expect(BANK.filter((b) => b.category === c && b.difficulty === d)).toHaveLength(2);
    for (const b of BANK) {
      expect(cleanQuestion({ text: b.text[0], answer: b.answer })).toMatchObject({ ok: true });
      expect(b.text[1]).toMatch(/[ก-๙]/);
      expect(b.text[0]).not.toMatch(/[ก-๙]/);
      for (const t of b.text) expect((t.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, '')))).not.toContain(b.answer);
    }
  });
  it('does not repeat until it runs out', () => {
    const used: string[] = [];
    for (let i = 0; i < BANK.length; i++) used.push(drawFromBank('food', 'easy', 'en', used).id);
    expect(new Set(used).size).toBe(BANK.length);
    expect(drawFromBank('food', 'easy', 'th', used).question.text).toBeTruthy();
  });
});
