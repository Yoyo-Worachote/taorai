import { ALL_TOO_HIGH, type PlayerScore, type Slot, type SlotId } from './types.ts';

/** Round-robin setter schedule: nobody sets twice more than anybody else. */
export function buildRotation(order: string[], rounds: number): string[] {
  if (order.length === 0) return [];
  return Array.from({ length: rounds }, (_, i) => order[i % order.length]);
}

/** After someone leaves, re-deal the rounds from `from` on to whoever has set least so far. */
export function redealRotation(rotation: string[], from: number, remaining: string[]): string[] {
  const done = rotation.slice(0, from);
  if (remaining.length === 0) return done;
  const count = new Map(remaining.map((id) => [id, done.filter((x) => x === id).length]));
  const lastTurn = new Map(remaining.map((id) => [id, done.lastIndexOf(id)]));
  const out = [...done];
  for (let i = from; i < rotation.length; i++) {
    const next = [...remaining].sort((a, b) => count.get(a)! - count.get(b)! || lastTurn.get(a)! - lastTurn.get(b)!)[0];
    count.set(next, count.get(next)! + 1);
    lastTurn.set(next, i);
    out.push(next);
  }
  return out;
}

/** Sorted, merged estimate slots with ALL TOO HIGH in front. */
export function buildSlots(guesses: Record<string, number>): Slot[] {
  const byValue = new Map<number, string[]>();
  for (const [id, v] of Object.entries(guesses)) byValue.set(v, [...(byValue.get(v) ?? []), id]);
  const slots = [...byValue].sort((a, b) => a[0] - b[0]).map(([value, playerIds]): Slot => ({ id: `g:${value}`, value, playerIds }));
  return [{ id: ALL_TOO_HIGH, value: null, playerIds: [] }, ...slots];
}

/** Closest without going over. Null when there is no estimate at all. */
export function findWinningSlot(slots: Slot[], answer: number): SlotId | null {
  const estimates = slots.filter((s) => s.value !== null);
  if (estimates.length === 0) return null;
  let best: Slot | null = null;
  for (const s of estimates) if (s.value! <= answer && (best === null || s.value! > best.value!)) best = s;
  return best ? best.id : ALL_TOO_HIGH;
}

export function scoreRound(slots: Slot[], bets: Record<string, SlotId[]>, winningSlot: SlotId | null, answer: number, eligible: string[]): Record<string, PlayerScore> {
  const win = slots.find((s) => s.id === winningSlot);
  const out: Record<string, PlayerScore> = {};
  for (const id of eligible) {
    const placed = bets[id] ?? [];
    const markersWon = winningSlot === null ? 0 : placed.filter((s) => s === winningSlot).length;
    const owns = win !== undefined && win.value !== null && win.playerIds.includes(id);
    const ownerBonus = owns ? 1 : 0;
    const exactBonus = owns && win.value === answer ? 1 : 0;
    out[id] = { markersPlaced: placed.length, markersWon, betPoints: markersWon, ownerBonus, exactBonus, total: markersWon + ownerBonus + exactBonus };
  }
  return out;
}

/** Standard competition ranking: ties share a rank (1, 1, 3). */
export function rankByScore<T extends { total: number }>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  return sorted.map((r) => ({ ...r, rank: 1 + sorted.filter((x) => x.total > r.total).length }));
}
