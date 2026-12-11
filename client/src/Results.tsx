import type { ReactNode } from 'react';
import type { RoomView } from '../../shared/types.ts';
import { formatNumber } from '../../shared/numbers.ts';
import { send } from './net.ts';
import { useLang } from './i18n.ts';
import { QuestionMeta } from './Game.tsx';
import { Board, Leaderboard, PlayerTag, nameOf, useAction } from './ui.tsx';

export function Results({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const r = view.result!;
  const q = r.question;
  const isHost = view.players.find((p) => p.id === view.you)!.isHost;
  const last = view.round + 1 >= view.rotation.length;
  const rows = Object.entries(r.scores).sort((a, b) => b[1].total - a[1].total);
  const next = isHost || view.setterId === view.you
    ? <button type="button" className="primary big" disabled={busy} onClick={() => run(() => send('next'))}>{t(last ? 'finishGame' : 'nextRound')}</button>
    : <p>{t('waitNext', { name: nameOf(view, view.setterId) })}</p>;
  return (
    <>
      <section className="question-card answer-card">
        <p className="question small">{q.text}</p>
        <p className="answer-label">{t('theAnswer')}</p>
        <p className={`answer ${formatNumber(q.answer).length > 12 ? 'long' : ''}`}>{formatNumber(q.answer, q.unit)} <small>{q.unit}</small></p>
        {q.explanation && <p className="why">{q.explanation}</p>}
        <QuestionMeta q={q} />
        {q.source && <p className="meta">{t('source')}: {q.source}</p>}
      </section>
      {r.winningSlot === null ? <div className="area-head"><p className="note">{t('voidRound')}</p>{next}</div> : (
        <section className="table-area">
          <div className="area-head"><h2>{t('allGuesses')}</h2>{next}</div>
          <Board view={view} slots={r.slots} unit={q.unit} bets={r.bets} winning={r.winningSlot} autoLocked={r.autoLocked} />
        </section>
      )}
      {r.winningSlot !== null && (
        <section className="card">
          <h2>{t('roundScores')}</h2>
          <div className="scroll">
            <table className="scores">
              <thead><tr><th scope="col">{t('players')}</th><th scope="col">{t('s_markers')}</th><th scope="col">{t('s_owner')}</th><th scope="col">{t('s_exact')}</th><th scope="col">{t('s_round')}</th></tr></thead>
              <tbody>
                {rows.map(([id, s]) => (
                  <tr key={id} className={s.total ? '' : 'zero'}>
                    <th scope="row"><PlayerTag view={view} id={id} /></th>
                    <td>{s.markersWon}/{s.markersPlaced}{s.betPoints > 0 && <b> +{s.betPoints}</b>}</td>
                    <td>{s.ownerBonus ? <b>+1</b> : '–'}</td>
                    <td>{s.exactBonus ? <b>+1</b> : '–'}</td>
                    <td className="sum">+{s.total}</td>
                  </tr>
                ))}
                <tr className="zero"><th scope="row"><PlayerTag view={view} id={r.setterId} /></th><td colSpan={4}>{t('setterSat')}</td></tr>
              </tbody>
            </table>
          </div>
          {rows.every(([, s]) => s.total === 0) && <p className="sub">{t('nobodyScored')}</p>}
        </section>
      )}
    </>
  );
}

export function Final({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const table = view.standings ?? [];
  const winners = table.filter((s) => s.rank === 1);
  const rounds = table[0]?.perRound.length ?? 0;
  const isHost = view.players.find((p) => p.id === view.you)!.isHost;
  return (
    <main className="final">
      <section className="question-card answer-card">
        <p className="answer-label">{t('finalTitle')}</p>
        <h1 className="answer names">{rounds === 0 ? t('noWinner') : t(winners.length > 1 ? 'winTie' : 'wins', { names: winners.map((w) => w.name).join(', ') })}</h1>
        {isHost ? <button type="button" className="primary big" disabled={busy} onClick={() => run(() => send('rematch'))}>{t('rematch')}</button>
          : <p className="meta">{t('waitRematch', { name: nameOf(view, view.players.find((p) => p.isHost)?.id ?? null) })}</p>}
      </section>
      <section className="card"><h2>{t('leaderboard')}</h2><Leaderboard view={view} standings={table} /></section>
      {rounds > 0 && (
        <>
          <section className="card">
            <h2>{t('summary')}</h2>
            <div className="scroll"><table className="scores">
              <thead><tr><th scope="col">{t('players')}</th><th scope="col">{t('f_winning')}</th><th scope="col">{t('f_exact')}</th><th scope="col">{t('f_bets')}</th></tr></thead>
              <tbody>{table.map((s) => <tr key={s.playerId}><th scope="row">{s.name}</th><td>{s.winningEstimates}</td><td>{s.exactAnswers}</td><td>{s.markersWon}/{s.markersPlaced}</td></tr>)}</tbody>
            </table></div>
          </section>
          <section className="card">
            <h2>{t('perRound')}</h2>
            <div className="scroll"><table className="scores">
              <thead><tr><th scope="col">{t('players')}</th>{Array.from({ length: rounds }, (_, i) => <th key={i} scope="col">{i + 1}</th>)}<th scope="col">{t('s_total')}</th></tr></thead>
              <tbody>{table.map((s) => <tr key={s.playerId}><th scope="row">{s.name}</th>{s.perRound.map((n, i) => <td key={i} className={n ? '' : 'nil'}>{view.rotation[i] === s.playerId ? '·' : n}</td>)}<td className="sum">{s.total}</td></tr>)}</tbody>
            </table></div>
          </section>
        </>
      )}
    </main>
  );
}
