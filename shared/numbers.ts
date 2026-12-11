/** Largest magnitude accepted for guesses and answers; keeps values exact in a double. */
export const MAX_ABS = 1e15;

/** Parse what a person types. Accepts Thai digits, thousands separators and decimals; null when not a plain number. */
export function parseNumber(input: string): number | null {
  let s = input.trim().replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 0x0e50));
  s = s.replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!/^[+-]?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$|^[+-]?\.\d+$/.test(s)) return null;
  return cleanNumber(Number(s.replace(/,/g, '')));
}

/** Normalise an already-numeric value, or null if it is out of bounds. Rounds to 6 decimals; -0 becomes 0. */
export function cleanNumber(n: unknown): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > MAX_ABS) return null;
  const r = Math.abs(n) < 1e9 ? Math.round(n * 1e6) / 1e6 : n;
  return r === 0 ? 0 : r;
}

const YEAR_UNIT = /^(year(?!s)|ค\.ศ\.|พ\.ศ\.|ปี ค\.ศ\.|ปี พ\.ศ\.)/i;

/** Group thousands, except for calendar years ("1969", not "1,969"). */
export function formatNumber(n: number, unit = ''): string {
  const isYear = YEAR_UNIT.test(unit) && Number.isInteger(n) && Math.abs(n) < 10000;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 6, useGrouping: !isYear }).format(n);
}
