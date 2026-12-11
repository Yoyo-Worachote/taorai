import { useState, type ReactNode } from 'react';
import { CATEGORIES, DIFFICULTIES, MAX_ROUNDS, MIN_PLAYERS, ROUND_OPTIONS, TIMER_OPTIONS, type RoomView, type Settings } from '../../shared/types.ts';
import { send } from './net.ts';
import { useLang, type Key } from './i18n.ts';
import { ConfirmButton, Field, PlayerTag, Presence, nameOf, say, sayError, useAction } from './ui.tsx';

export function Lobby({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const me = view.players.find((p) => p.id === view.you)!;
  const online = view.players.filter((p) => p.connected);
  const enough = online.length >= MIN_PLAYERS;
  const allReady = online.every((p) => p.isHost || p.ready);
  const host = view.players.find((p) => p.isHost);
  const link = `${location.origin}/r/${view.code}`;

  return (
    <main className="lobby">
      <h1 className="sr">{t('lobby')}</h1>
      <section className="card invite">
        <span className="label">{t('roomCode')}</span>
        <strong className="room-code">{view.code}</strong>
        <button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => say(t('copied')), () => say(t('copyFailed', { link }), true)) ?? say(t('copyFailed', { link }), true)}>{t('copyLink')}</button>
      </section>

      <div className="stack">
      <section className="card">
        <h2>{t('players')} <span className="count">{view.players.length}</span></h2>
        <ul className="roster">
          {view.players.map((p) => (
            <li key={p.id}>
              <PlayerTag view={view} id={p.id} />
              <Presence view={view} p={p} />
              {!p.isHost && p.connected && <i className={`badge ${p.ready ? 'ok' : 'dim'}`}>{t(p.ready ? 'ready' : 'notReady')}</i>}
              {me.isHost && p.id !== me.id && <ConfirmButton className="link" label={t('remove')} ask={t('removeAsk', { name: p.name })} onYes={() => run(() => send('kick', { playerId: p.id }))} />}
            </li>
          ))}
        </ul>
        <div className="lobby-go">
          {!enough && <p className="sub">{t('needPlayers', { n: MIN_PLAYERS })}</p>}
          {me.isHost ? (
            <>
              {enough && !allReady && <p className="sub">{t('notAllReady')}</p>}
              <button type="button" className="primary big" disabled={busy || !enough} onClick={() => run(() => send('start'))}>{t(enough && !allReady ? 'startNotReady' : 'start')}</button>
            </>
          ) : (
            <>
              <button type="button" className={me.ready ? 'big' : 'primary big'} disabled={busy} onClick={() => run(() => send('ready', { ready: !me.ready }))}>{t(me.ready ? 'notReadyYet' : 'imReady')}</button>
              <p className="sub">{t('waitingHost', { name: host?.name ?? '?' })}</p>
            </>
          )}
        </div>
      </section>

      <section className="card">
        <div className="page-head"><h2>{t('rotation')}</h2>{me.isHost && <button type="button" className="link" disabled={busy} onClick={() => run(() => send('shuffle'))}>{t('shuffle')}</button>}</div>
        <ol className="rotation">{view.rotation.map((id, i) => <li key={i}><span>{i + 1}</span><PlayerTag view={view} id={id} /></li>)}</ol>
      </section>
      </div>

      <div className="stack">
      <SettingsPanel view={view} canEdit={me.isHost} />

      {view.history.length > 0 && (
        <section className="card">
          <h2>{t('pastGames')}</h2>
          <ul className="plain">{view.history.map((g) => <li key={g.endedAt}>{t('pastGame', { n: g.rounds, name: g.standings.filter((s) => s.rank === 1).map((s) => s.name).join(', ') })}</li>)}</ul>
        </section>
      )}
      </div>
    </main>
  );
}

function SettingsPanel({ view, canEdit }: { view: RoomView; canEdit: boolean }): ReactNode {
  const { t } = useLang();
  const s = view.settings;
  const preset = ROUND_OPTIONS.includes(s.rounds);
  const [custom, setCustom] = useState(!preset);
  const set = (patch: Partial<Settings>): void => void send('settings', patch).catch(sayError);
  const choice = <K extends keyof Settings>(key: K, label: Key, options: readonly (readonly [Settings[K] & (string | number), string])[]): ReactNode => (
    <Field label={t(label)}>
      <select disabled={!canEdit} value={String(s[key])} onChange={(e) => set({ [key]: options.find(([v]) => String(v) === e.target.value)![0] })}>
        {options.map(([v, text]) => <option key={String(v)} value={String(v)}>{text}</option>)}
      </select>
    </Field>
  );
  const timer = TIMER_OPTIONS.map((n) => [n, n ? t('seconds', { n }) : t('noLimit')] as const);
  const isCustom = custom || !preset;

  return (
    <section className="card settings">
      <h2>{t('settings')}</h2>
      <div className="cols">
        <Field label={t('rounds')}>
          <select disabled={!canEdit} value={isCustom ? 'custom' : s.rounds} onChange={(e) => { if (e.target.value === 'custom') setCustom(true); else { setCustom(false); set({ rounds: Number(e.target.value) }); } }}>
            {ROUND_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
            <option value="custom">{t('custom')}{isCustom && !custom ? ` (${s.rounds})` : ''}</option>
          </select>
        </Field>
        {isCustom && (
          <Field label={t('customRounds', { max: MAX_ROUNDS })}>
            <input type="number" min={1} max={MAX_ROUNDS} disabled={!canEdit} key={s.rounds} defaultValue={s.rounds}
              onBlur={(e) => { const n = Math.min(MAX_ROUNDS, Math.max(1, Math.round(Number(e.target.value)) || s.rounds)); e.target.value = String(n); if (n !== s.rounds) set({ rounds: n }); }}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          </Field>
        )}
        {choice('mode', 'mode', [['ai', t('mode_ai')], ['custom', t('mode_custom')], ['mixed', t('mode_mixed')]])}
        {choice('language', 'gameLang', [['th', 'ไทย'], ['en', 'English']])}
        {s.mode !== 'custom' && choice('category', 'category', (['random', ...CATEGORIES] as const).map((c) => [c, t(`cat_${c}`)] as const))}
        {s.mode !== 'custom' && choice('difficulty', 'difficulty', (['mixed', ...DIFFICULTIES] as const).map((d) => [d, t(`dif_${d}`)] as const))}
        {choice('guessSeconds', 'guessTimer', timer)}
        {choice('betSeconds', 'betTimer', timer)}
      </div>
      {s.mode !== 'custom' && !view.aiAvailable && <p className="note">{t('aiOff')}</p>}
      <label className="check"><input type="checkbox" disabled={!canEdit} checked={s.allowSelfBet} onChange={(e) => set({ allowSelfBet: e.target.checked })} /> {t('selfBet')}</label>
      <label className="check"><input type="checkbox" disabled={!canEdit} checked={s.publicBets} onChange={(e) => set({ publicBets: e.target.checked })} /> {t('publicBets')}</label>
      {!canEdit && <p className="sub">{t('host')}: {nameOf(view, view.players.find((p) => p.isHost)?.id ?? null)}</p>}
    </section>
  );
}
