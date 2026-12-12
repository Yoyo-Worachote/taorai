import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CATEGORIES, DIFFICULTIES, MARKERS, REVEAL_MS, SHOWDOWN_MS, type CategoryChoice, type DifficultyChoice, type RoomView, type RoundQuestion, type SlotId } from '../../shared/types.ts';
import { formatNumber, parseNumber } from '../../shared/numbers.ts';
import { send } from './net.ts';
import { addQuestions } from './library.ts';
import { useLang, type Key } from './i18n.ts';
import { QuestionForm, QuestionList } from './Library.tsx';
import { Lobby } from './Lobby.tsx';
import { Final, Results } from './Results.tsx';
import { Board, ConfirmButton, Countdown, Leaderboard, nameOf, names, say, sayError, useAction } from './ui.tsx';

export function Room({ view }: { view: RoomView }): ReactNode {
  if (view.phase === 'lobby') return <Lobby view={view} />;
  if (view.phase === 'final') return <Final view={view} />;
  return <Round view={view} key={view.round} />;
}

const STEPS = [['prepare', ['prepare']], ['guessing', ['guessing', 'reveal']], ['betting', ['betting']], ['answer', ['showdown', 'results']]] as const;

function Round({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const isSetter = view.setterId === view.you;
  const me = view.players.find((p) => p.id === view.you)!;
  const at = STEPS.findIndex(([, phases]) => (phases as readonly string[]).includes(view.phase));
  // Start each new phase at the top, so phones do not stay scrolled past the new content.
  useEffect(() => { window.scrollTo({ top: 0 }); }, [view.phase]);
  return (
    <main className="game">
      <div className="round-head">
        <p className="round-no">{t('roundOf', { n: view.round + 1, total: view.rotation.length })}</p>
        <p className={`setter ${isSetter ? 'mine' : ''}`}>{isSetter ? t('youSet') : t('setterIs', { name: nameOf(view, view.setterId) })}</p>
        <ol className="steps">{STEPS.map(([name], i) => <li key={name} aria-current={i === at ? 'step' : undefined} className={i < at ? 'done' : ''}>{t(`step_${name}` as Key)}</li>)}</ol>
        <p className="sr" aria-live="polite">{t(`step_${STEPS[at]?.[0] ?? 'prepare'}` as Key)}</p>
      </div>
      <div className="stage">
        {!me.inGame && <p className="note">{t('watchNote')}</p>}
        {view.phase === 'prepare' ? (isSetter ? <Prepare view={view} /> : <Waiting view={view} />)
          : view.phase === 'results' ? <Results view={view} />
          : (
            <>
              <QuestionCard view={view} />
              {view.phase === 'guessing' && <Guessing view={view} />}
              {view.phase === 'reveal' && <Reveal view={view} />}
              {view.phase === 'betting' && <Betting view={view} />}
              {view.phase === 'showdown' && <Showdown view={view} />}
            </>
          )}
      </div>
      <aside className="card side"><h2>{t('leaderboard')}</h2><Leaderboard view={view} standings={view.standings} gained={view.result ? Object.fromEntries(Object.entries(view.result.scores).map(([id, s]) => [id, s.total])) : undefined} /></aside>
    </main>
  );
}

// ---- choosing the question --------------------------------------------------

function Waiting({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const name = nameOf(view, view.setterId);
  const offline = !view.players.find((p) => p.id === view.setterId)?.connected;
  const isHost = view.players.find((p) => p.id === view.you)!.isHost;
  return (
    <section className="card wait">
      <h1>{t('prepWait', { name })}</h1>
      <p className="sub">{t('prepWaitSub')}</p>
      {offline && <p className="note">{t('setterOffline', { name })} {!isHost && t('waitOrHost')}</p>}
      {offline && isHost && <button type="button" className="primary" disabled={busy} onClick={() => run(() => send('houseQuestion'))}>{t('house')}</button>}
    </section>
  );
}

type Tab = 'ai' | 'write' | 'library';

function Prepare({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const { mode } = view.settings;
  const tabs: Tab[] = mode === 'ai' ? ['ai'] : mode === 'custom' ? ['write', 'library'] : ['ai', 'write', 'library'];
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const q = view.secret;
  const propose = async (question: unknown): Promise<void> => { await send('propose', { question }); document.getElementById('preview')?.scrollIntoView({ block: 'nearest' }); };
  return (
    <section className="card prepare">
      <h1>{t('prepTitle')}</h1>
      <p className="sub">{t('prepSub')}</p>
      {tabs.length > 1 && (
        <div className="tabs" role="tablist">
          {tabs.map((x) => <button key={x} type="button" role="tab" aria-selected={tab === x} onClick={() => setTab(x)}>{t(x === 'ai' && !view.aiAvailable ? 'tab_bank' : `tab_${x}`)}</button>)}
        </div>
      )}
      {tab === 'ai' && <Generate view={view} />}
      {tab === 'write' && <Write q={q} propose={propose} />}
      {tab === 'library' && <QuestionList onUse={(x) => void propose(x).catch(sayError)} />}
      {q && !view.generating && <Preview q={q} />}
    </section>
  );
}

function Write({ q, propose }: { q: RoundQuestion | null; propose: (question: unknown) => Promise<void> }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  return (
    <QuestionForm initial={q?.origin === 'custom' ? q : null} actions={(read) => (
      <>
        <button type="button" disabled={busy} onClick={() => run(async () => { await addQuestions([read()]); say(t('saved')); })}>{t('saveToLibrary')}</button>
        <button type="button" className="primary" disabled={busy} onClick={() => run(async () => propose(read()))}>{t('usePreview')}</button>
      </>
    )} />
  );
}

function Generate({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const [category, setCategory] = useState<CategoryChoice>(view.settings.category);
  const [difficulty, setDifficulty] = useState<DifficultyChoice>(view.settings.difficulty);
  return (
    <div className="generate">
      <div className="cols">
        <label className="field"><span>{t('category')}</span><select value={category} onChange={(e) => setCategory(e.target.value as CategoryChoice)}>{(['random', ...CATEGORIES] as const).map((c) => <option key={c} value={c}>{t(`cat_${c}`)}</option>)}</select></label>
        <label className="field"><span>{t('difficulty')}</span><select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyChoice)}>{(['mixed', ...DIFFICULTIES] as const).map((d) => <option key={d} value={d}>{t(`dif_${d}`)}</option>)}</select></label>
      </div>
      <button type="button" className={view.secret ? '' : 'primary big'} disabled={busy || view.generating} onClick={() => run(() => send('generate', { category, difficulty }))}>
        {t(view.generating ? 'generating' : view.secret ? 'regenerate' : 'generate')}
      </button>
    </div>
  );
}

function Preview({ q }: { q: RoundQuestion }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  return (
    <div className="preview" id="preview">
      <div className="preview-public">
        <span className="label">{t('theySee')}</span>
        <p className="question">{q.text}</p>
        <QuestionMeta q={q} />
      </div>
      <div className="preview-secret">
        <span className="label">{t('onlyYou')}</span>
        <p className="secret-answer">{formatNumber(q.answer, q.unit)} <small>{q.unit}</small></p>
        {q.explanation && <p>{q.explanation}</p>}
        {q.source && <p className="sub">{t('source')}: {q.source}</p>}
        {q.fallbackReason && <p className="note">{t(`bank_${q.fallbackReason}`)}</p>}
        {q.origin === 'ai' && <p className="note">{t('checkAnswer')}</p>}
        <p className="sub">{t('keepSecret')}</p>
      </div>
      <button type="button" className="primary big" disabled={busy} onClick={() => run(() => send('approve'))}>{t('startRound')}</button>
    </div>
  );
}

// ---- playing ----------------------------------------------------------------

export function QuestionMeta({ q }: { q: Pick<RoundQuestion, 'unit' | 'category' | 'difficulty' | 'origin' | 'integerOnly'> }): ReactNode {
  const { t } = useLang();
  return <p className="meta">{[q.unit && `${t('unit')}: ${q.unit}`, q.category && t(`cat_${q.category}`), q.difficulty && t(`dif_${q.difficulty}`), t(`origin_${q.origin}`), q.integerOnly && t('wholeOnly')].filter(Boolean).join(' · ')}</p>;
}

function QuestionCard({ view }: { view: RoomView }): ReactNode {
  const q = view.question!;
  const total = view.phase === 'guessing' ? view.settings.guessSeconds * 1000
    : view.phase === 'betting' ? view.settings.betSeconds * 1000
    : view.phase === 'reveal' ? REVEAL_MS
    : view.phase === 'showdown' ? SHOWDOWN_MS : 0;
  return (
    <section className="question-card">
      <h1 className="question">{q.text}</h1>
      <QuestionMeta q={q} />
      {view.deadline !== null && total > 0 && <Countdown deadline={view.deadline} total={total} />}
    </section>
  );
}

function LockStatus({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const waiting = view.eligible.filter((id) => !view.locked.includes(id));
  return (
    <div className="lock-status" aria-live="polite">
      <p><b>{t('lockedCount', { n: view.locked.length, total: view.eligible.length })}</b>{waiting.length > 0 && <> {t('waitingFor', { names: names(view, waiting) })}</>}</p>
    </div>
  );
}

function HostTools({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [, run] = useAction();
  if (!view.players.find((p) => p.id === view.you)?.isHost) return null;
  const guessing = view.phase === 'guessing';
  return (
    <details className="host-tools">
      <summary>{t('hostTools')}</summary>
      <div className="row">
        <ConfirmButton className="" label={t(guessing ? 'endGuess' : 'endBet')} ask={t(guessing ? 'endGuessAsk' : 'endBetAsk')} onYes={() => run(() => send('endPhase'))} />
        {guessing && view.locked.map((id) => <button key={id} type="button" onClick={() => run(() => send('reopenGuess', { playerId: id }))}>{t('reopen', { name: nameOf(view, id) })}</button>)}
      </div>
    </details>
  );
}

function Guessing({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const locked = view.locked.includes(view.you);
  const canGuess = view.eligible.includes(view.you);
  const { unit } = view.question!;
  return (
    <section className="card guessing">
      {view.secret && <p className="note">{t('setterWaits', { n: `${formatNumber(view.secret.answer, unit)} ${unit}`.trim() })}</p>}
      {canGuess && locked && <p className="locked-guess">{t('guessLocked', { n: `${formatNumber(view.myGuess!, unit)} ${unit}`.trim() })}</p>}
      {canGuess && !locked && <GuessForm view={view} />}
      <LockStatus view={view} />
      <HostTools view={view} />
    </section>
  );
}

function GuessForm({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [text, setText] = useState(view.myGuess === null ? '' : String(view.myGuess));
  const [busy, run] = useAction();
  const { unit, integerOnly } = view.question!;
  const value = parseNumber(text);
  const valid = value !== null && (!integerOnly || Number.isInteger(value));
  const problem = text.trim() !== '' && text.trim() !== '-' && !valid ? t(value === null ? 'e_GUESS_INVALID' : 'e_GUESS_INTEGER') : null;

  // Keep an unlocked draft on the server, so a timer or a reconnect does not lose it.
  const saved = useRef(view.myGuess);
  const draft = valid ? value : null;
  useEffect(() => {
    if (draft === null || draft === saved.current) return;
    const id = setTimeout(() => { saved.current = draft; send('guess', { value: draft }).catch(() => { /* sent again on lock */ }); }, 500);
    return () => clearTimeout(id);
  }, [draft]);

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (draft === null) return;
    saved.current = draft; // cancels any pending draft save
    run(() => send('guess', { value: draft, lock: true }));
  };
  return (
    <form className="guess-form" onSubmit={submit}>
      <label htmlFor="guess">{t('yourGuess')}</label>
      <div className="guess-row">
        <button type="button" className="sign" aria-label={t('flipSign')} onClick={() => setText((s) => (s.startsWith('-') ? s.slice(1) : `-${s}`))}>±</button>
        <input id="guess" autoFocus inputMode="decimal" autoComplete="off" value={text} maxLength={24} onChange={(e) => setText(e.target.value)} aria-invalid={!!problem} aria-describedby="guess-help" />
        {unit && <span className="unit">{unit}</span>}
      </div>
      <p id="guess-help" className={problem ? 'problem' : 'sub'}>{problem ?? (draft !== null && Math.abs(draft) >= 1000 ? `${formatNumber(draft, unit)} ${unit}` : t('guessHint'))}</p>
      <button className="primary big" disabled={!valid || busy}>{t('lockGuess')}</button>
    </form>
  );
}

function Reveal({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const isHost = view.players.find((p) => p.id === view.you)!.isHost;
  const silent = view.eligible.filter((id) => !view.slots!.some((s) => s.playerIds.includes(id)));
  return (
    <section className="table-area">
      <div className="area-head">
        <h2>{t('revealTitle')}</h2>
        {view.setterId === view.you || isHost ? <button type="button" className="primary" disabled={busy} onClick={() => run(() => send('openBetting'))}>{t('openBetting')}</button> : <p>{t('bettingSoon')}</p>}
      </div>
      <Board view={view} slots={view.slots!} unit={view.question!.unit} autoLocked={view.autoLocked} />
      {silent.length > 0 && <p>{t('noGuess', { names: names(view, silent) })}</p>}
    </section>
  );
}

function Betting({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const [mine, setMine] = useState<SlotId[]>(view.myBets);
  const canBet = view.eligible.includes(view.you);
  const locked = view.locked.includes(view.you);
  const active = canBet && !locked;
  const place = (next: SlotId[]): void => {
    setMine(next);
    send('bet', { slots: next }).catch((e: unknown) => { setMine(view.myBets); sayError(e); });
  };
  const left = MARKERS - mine.length;
  return (
    <section className="table-area">
      <div className="area-head">
        <div>
          <h2>{t('betTitle')}</h2>
          <p>{!canBet ? t('setterBets') : locked ? t('betsLocked') : left > 0 ? t('betSub', { n: left }) : t('betNone')}</p>
        </div>
        {active && <button type="button" className="primary" disabled={busy} onClick={() => run(() => send('bet', { slots: mine, lock: true }))}>{t(mine.length ? 'lockBets' : 'lockNoBets')}</button>}
      </div>
      <Board view={view} slots={view.slots!} unit={view.question!.unit} autoLocked={view.autoLocked} mine={active ? mine : view.myBets} bets={view.bets}
        onAdd={active ? (id) => place([...(left > 0 ? mine : mine.slice(1)), id]) : undefined}
        onTake={active ? (id) => place(mine.toSpliced(mine.lastIndexOf(id), 1)) : undefined} />
      <div className="card"><LockStatus view={view} /><HostTools view={view} /></div>
    </section>
  );
}

function Showdown({ view }: { view: RoomView }): ReactNode {
  const { t } = useLang();
  const [busy, run] = useAction();
  const isHost = view.players.find((p) => p.id === view.you)!.isHost;
  return (
    <section className="table-area">
      <div className="area-head">
        <div><h2>{t('showTitle')}</h2><p>{t('showSub', { name: nameOf(view, view.setterId) })}</p></div>
        {(view.setterId === view.you || isHost) && <button type="button" className="primary big" disabled={busy} onClick={() => run(() => send('revealAnswer'))}>{t('revealAnswer')}</button>}
      </div>
      <Board view={view} slots={view.slots!} unit={view.question!.unit} bets={view.bets} />
    </section>
  );
}
