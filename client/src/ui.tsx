import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ALL_TOO_HIGH, type PlayerStats, type PublicPlayer, type RoomView, type Slot, type SlotId } from '../../shared/types.ts';
import { formatNumber } from '../../shared/numbers.ts';
import { NetError, useNet } from './net.ts';
import { errorText, setLang, useLang } from './i18n.ts';

// ---- navigation -------------------------------------------------------------

const navListeners = new Set<() => void>();
export function navigate(path: string): void {
  if (path !== location.pathname) history.pushState(null, '', path);
  window.scrollTo(0, 0);
  hush();
  for (const f of navListeners) f();
}
window.addEventListener('popstate', () => { for (const f of navListeners) f(); });
export const usePath = (): string => useSyncExternalStore((f) => { navListeners.add(f); return () => navListeners.delete(f); }, () => location.pathname);

// ---- messages ---------------------------------------------------------------

let toast: { id: number; text: string; bad: boolean } | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const toastListeners = new Set<() => void>();
export function say(text: string, bad = false): void {
  toast = { id: (toast?.id ?? 0) + 1, text, bad };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast = null; for (const f of toastListeners) f(); }, 5000);
  for (const f of toastListeners) f();
}
export function hush(): void { toast = null; for (const f of toastListeners) f(); }
export function sayError(e: unknown): void { say(errorText(e instanceof NetError ? e.message : 'OTHER'), true); }

export function Toast(): ReactNode {
  const t = useSyncExternalStore((f) => { toastListeners.add(f); return () => toastListeners.delete(f); }, () => toast);
  const ref = useRef<HTMLDivElement>(null);
  // A popover joins the top layer, so messages show above an open dialog too.
  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (t) el.showPopover();
  }, [t]);
  return <div ref={ref} popover="manual" className="toast-area" role="status" aria-live="polite">{t && <div key={t.id} className={`toast ${t.bad ? 'bad' : ''}`}>{t.text}</div>}</div>;
}

// ---- building blocks --------------------------------------------------------

export function Logo({ small }: { small?: boolean }): ReactNode {
  return (
    <span className={`logo ${small ? 'small' : ''}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="26" y="38" width="38" height="17" fill="#ffc629" />
        <path d="M34 38v8M42 38v11M50 38v8M58 38v11" stroke="#2a1e05" strokeWidth="2.6" />
        <circle cx="27" cy="28" r="27" fill="#ffc629" />
        <circle cx="27" cy="28" r="18" fill="#d9402b" />
        <path d="M20.5 23.5a6.5 6.5 0 1 1 9.6 5.7c-2 1.1-3.1 2.2-3.1 4.6" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" />
        <circle cx="27" cy="40" r="2.7" fill="#fff" />
      </svg>
      <span className="logo-word">Taorai</span>
      <span className="logo-th" lang="th">เท่าไหร่?</span>
    </span>
  );
}

export function LangSwitch(): ReactNode {
  const { lang, t } = useLang();
  return (
    <div className="lang" role="group" aria-label={t('language')}>
      <button type="button" lang="th" aria-pressed={lang === 'th'} onClick={() => setLang('th')}>ไทย</button>
      <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }): ReactNode {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="modal">
        <header><h2>{title}</h2><button type="button" className="icon" aria-label={t('close')} onClick={onClose}>×</button></header>
        {children}
      </div>
    </dialog>
  );
}

/** A button that asks before doing something hard to undo. */
export function ConfirmButton({ ask, label, onYes, className = 'quiet' }: { ask: string; label: string; onYes: () => void; className?: string }): ReactNode {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          <p>{ask}</p>
          <div className="row end">
            <button type="button" className="quiet" onClick={() => setOpen(false)}>{t('cancel')}</button>
            <button type="button" className="danger" onClick={() => { setOpen(false); onYes(); }}>{label}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }): ReactNode {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

/** Runs an async action once at a time and reports failures. */
export function useAction(): [busy: boolean, run: (f: () => Promise<unknown>) => void] {
  const [busy, setBusy] = useState(false);
  const run = (f: () => Promise<unknown>): void => {
    if (busy) return;
    setBusy(true);
    f().catch(sayError).finally(() => setBusy(false));
  };
  return [busy, run];
}

export const nameOf = (view: RoomView, id: string | null): string => view.players.find((p) => p.id === id)?.name ?? '?';
const colorOf = (view: RoomView, id: string): number => view.players.find((p) => p.id === id)?.color ?? 0;
export const names = (view: RoomView, ids: string[]): string => ids.map((id) => nameOf(view, id)).join(', ');

export function Disc({ color, label, count }: { color: number; label?: string; count?: number }): ReactNode {
  return <span className={`disc c${color}`} title={label} role={label ? 'img' : undefined} aria-label={label}>{count && count > 1 ? count : null}</span>;
}

export function PlayerTag({ view, id }: { view: RoomView; id: string }): ReactNode {
  const { t } = useLang();
  return <span className="tag"><Disc color={colorOf(view, id)} /><span className="tag-name">{nameOf(view, id)}</span>{id === view.you && <em>{t('you')}</em>}</span>;
}

export function Countdown({ deadline, total }: { deadline: number; total: number }): ReactNode {
  const { clockOffset } = useNet();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, []);
  const left = Math.max(0, deadline - now - clockOffset);
  return (
    <div className={`countdown ${left < Math.min(10_000, total / 2) ? 'hurry' : ''}`} role="timer">
      <span className="tape" style={{ width: `${Math.min(100, (left / total) * 100)}%` }} />
      <b>{Math.ceil(left / 1000)}</b>
    </div>
  );
}

// ---- the tape: estimates from low to high -----------------------------------

interface BoardProps {
  view: RoomView;
  slots: Slot[];
  unit: string;
  bets?: Record<string, SlotId[]> | null;
  mine?: SlotId[];
  winning?: SlotId | null;
  autoLocked?: string[];
  onAdd?: (id: SlotId) => void;
  onTake?: (id: SlotId) => void;
}

export function Board({ view, slots, unit, bets, mine = [], winning, autoLocked = [], onAdd, onTake }: BoardProps): ReactNode {
  const { t } = useLang();
  return (
    <ol className="board">
      {slots.map((slot) => {
        const low = slot.id === ALL_TOO_HIGH;
        const label = low ? t('allTooHigh') : `${formatNumber(slot.value!, unit)}${unit ? ` ${unit}` : ''}`;
        const placed = mine.filter((x) => x === slot.id).length;
        const own = slot.playerIds.includes(view.you);
        const blocked = own && !view.settings.allowSelfBet;
        const backers = Object.entries(bets ?? {}).map(([id, list]) => ({ id, n: list.filter((x) => x === slot.id).length })).filter((b) => b.n > 0);
        const body = (
          <>
            <span className={`slot-value ${!low && formatNumber(slot.value!).length > 10 ? 'long' : ''}`}>{low ? t('allTooHigh') : formatNumber(slot.value!, unit)}{!low && unit && <small>{unit}</small>}</span>
            <span className="slot-people">
              {low ? <span className="slot-note">{t('allTooHighSub')}</span> : slot.playerIds.map((id) => (
                <span key={id}><PlayerTag view={view} id={id} />{autoLocked.includes(id) && <i className="badge">{t('autoLocked')}</i>}</span>
              ))}
            </span>
            {(bets || placed > 0) && (
              <span className="slot-bets">
                {bets
                  ? backers.map((b) => <Disc key={b.id} color={colorOf(view, b.id)} count={b.n} label={`${nameOf(view, b.id)} ×${b.n}`} />)
                  : Array.from({ length: placed }, (_, i) => <Disc key={i} color={colorOf(view, view.you)} />)}
              </span>
            )}
          </>
        );
        return (
          <li key={slot.id} className={`slot ${low ? 'low' : ''} ${winning === slot.id ? 'won' : winning !== undefined && winning !== null ? 'lost' : ''} ${placed ? 'backed' : ''}`}>
            {winning === slot.id && <span className="won-flag">{t('winner')}</span>}
            {onAdd ? (
              <>
                <button type="button" className="slot-body" disabled={blocked} aria-label={`${t('addMarker', { slot: label })}${placed ? ` (${placed})` : ''}`} onClick={() => onAdd(slot.id)}>{body}{blocked && <span className="slot-note">{t('noSelfBet')}</span>}</button>
                {placed > 0 && onTake && <button type="button" className="take" onClick={() => onTake(slot.id)}>{t('takeMarker')}</button>}
              </>
            ) : <div className="slot-body">{body}</div>}
          </li>
        );
      })}
    </ol>
  );
}

// ---- leaderboard: one pulled-out tape per player ----------------------------

export function Leaderboard({ view, standings, gained }: { view: RoomView; standings?: PlayerStats[] | null; gained?: Record<string, number> }): ReactNode {
  const { t } = useLang();
  const inGame = view.players.filter((p) => p.inGame);
  const rows = (standings ?? [...inGame].sort((a, b) => b.score - a.score).map((p) => ({ playerId: p.id, total: p.score, rank: 1 + inGame.filter((x) => x.score > p.score).length })))
    .map((r) => ({ id: r.playerId, total: r.total, rank: r.rank, player: view.players.find((p) => p.id === r.playerId) }));
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <ol className="leaders">
      {rows.map((r) => (
        <li key={r.id} className={r.id === view.you ? 'me' : ''}>
          <span className="rank">{r.rank}</span>
          <span className="who">
            <span className="who-line">{r.player && <PlayerTag view={view} id={r.id} />}{r.player && <Presence view={view} p={r.player} />}</span>
            <span className="tape" style={{ width: `${(r.total / max) * 100}%` }} />
          </span>
          <b>{r.total}{gained && <small className={gained[r.id] ? 'up' : ''}>{gained[r.id] ? `+${gained[r.id]}` : r.id === view.setterId ? '' : '+0'}</small>}<span className="sr"> {t('points', { n: '' })}</span></b>
        </li>
      ))}
    </ol>
  );
}

export function Presence({ view, p }: { view: RoomView; p: PublicPlayer }): ReactNode {
  const { t } = useLang();
  return (
    <span className="presence">
      {p.isHost && <i className="badge">{t('host')}</i>}
      {view.phase !== 'lobby' && view.phase !== 'final' && p.id === view.setterId && <i className="badge set">{t('setter')}</i>}
      {p.left ? <i className="badge dim">{t('left')}</i> : !p.connected ? <i className="badge dim">{t('offline')}</i> : view.phase !== 'lobby' && !p.inGame ? <i className="badge dim">{t('watching')}</i> : null}
    </span>
  );
}
