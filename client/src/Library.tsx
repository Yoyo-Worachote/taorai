import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CATEGORIES, DIFFICULTIES, type LibraryQuestion, type Question } from '../../shared/types.ts';
import { formatNumber } from '../../shared/numbers.ts';
import { LIMITS, cleanQuestion, cleanTags, parseImport, toCsv, toJson } from '../../shared/questions.ts';
import { NetError } from './net.ts';
import { addQuestions, deleteQuestion, listQuestions, updateQuestion, type Draft } from './library.ts';
import { useLang, type Key } from './i18n.ts';
import { ConfirmButton, Field, Modal, navigate, say, sayError, useAction } from './ui.tsx';

/** Fields for writing a question. `actions` receives a function that reads and validates the form. */
export function QuestionForm({ initial, actions, withTags }: { initial?: Partial<LibraryQuestion> | Question | null; withTags?: boolean; actions: (read: () => Draft) => ReactNode }): ReactNode {
  const { t } = useLang();
  const ref = useRef<HTMLFormElement>(null);
  const init = (initial ?? {}) as Partial<LibraryQuestion>;
  const read = (): Draft => {
    const d = Object.fromEntries(new FormData(ref.current!));
    const res = cleanQuestion({ ...d, integerOnly: d.integerOnly === 'on' });
    if (!res.ok) throw new NetError(res.error);
    return { ...res.question, tags: withTags ? cleanTags(d.tags) : (init.tags ?? []) };
  };
  return (
    <form ref={ref} className="qform" onSubmit={(e: FormEvent) => e.preventDefault()}>
      <Field label={t('q_text')}><textarea name="text" rows={2} maxLength={LIMITS.text} defaultValue={init.text} /></Field>
      <div className="cols">
        <Field label={t('q_answer')}><input name="answer" inputMode="decimal" autoComplete="off" defaultValue={init.answer} /></Field>
        <Field label={t('q_unit')}><input name="unit" maxLength={LIMITS.unit} placeholder={t('unitEx')} defaultValue={init.unit} /></Field>
        <Field label={t('q_category')}><select name="category" defaultValue={init.category ?? ''}><option value="">{t('none')}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat_${c}`)}</option>)}</select></Field>
        <Field label={t('q_difficulty')}><select name="difficulty" defaultValue={init.difficulty ?? ''}><option value="">{t('none')}</option>{DIFFICULTIES.map((d) => <option key={d} value={d}>{t(`dif_${d}`)}</option>)}</select></Field>
      </div>
      <Field label={t('q_explanation')}><textarea name="explanation" rows={2} maxLength={LIMITS.explanation} defaultValue={init.explanation} /></Field>
      <Field label={t('q_source')}><input name="source" maxLength={LIMITS.source} defaultValue={init.source} /></Field>
      {withTags && <Field label={t('q_tags')}><input name="tags" defaultValue={init.tags?.join('; ')} /></Field>}
      <label className="check"><input type="checkbox" name="integerOnly" defaultChecked={init.integerOnly} /> {t('q_integer')}</label>
      <div className="row end">{actions(read)}</div>
    </form>
  );
}

/** The saved questions. With `onUse`, it is a picker for the setter. */
export function QuestionList({ onUse }: { onUse?: (q: LibraryQuestion) => void }): ReactNode {
  const { t } = useLang();
  const [list, setList] = useState<LibraryQuestion[] | null>(null);
  const [find, setFind] = useState('');
  const [edit, setEdit] = useState<LibraryQuestion | 'new' | null>(null);
  const [busy, run] = useAction();
  const load = (): Promise<void> => listQuestions().then(setList);
  useEffect(() => { load().catch((e: unknown) => { setList([]); sayError(e); }); }, []);

  const needle = find.trim().toLowerCase();
  const shown = (list ?? []).filter((q) => !needle || [q.text, q.unit, q.source, ...q.tags, q.category ? t(`cat_${q.category}`) : ''].some((s) => s.toLowerCase().includes(needle)));

  const importFile = (file: File): void => run(async () => {
    let res;
    try { res = parseImport(await file.text(), /\.json$/i.test(file.name) ? 'json' : 'csv'); } catch { say(t('importBad'), true); return; }
    const n = res.questions.length ? await addQuestions(res.questions.slice(0, 500)) : 0;
    say(t('imported', { n, bad: res.rejected + res.questions.length - n }));
    await load();
  });
  const download = (name: string, type: string, text: string): void => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <>
      <div className="lib-tools">
        <input type="search" aria-label={t('search')} placeholder={t('search')} value={find} onChange={(e) => setFind(e.target.value)} />
        {!onUse && (
          <>
            <button type="button" className="primary" onClick={() => setEdit('new')}>{t('add')}</button>
            <label className="button">{t('importFile')}<input type="file" className="sr" accept=".csv,.json,text/csv,application/json" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importFile(f); }} /></label>
            {!!list?.length && <button type="button" onClick={() => download('taorai-questions.csv', 'text/csv', toCsv(list))}>{t('exportCsv')}</button>}
            {!!list?.length && <button type="button" onClick={() => download('taorai-questions.json', 'application/json', toJson(list))}>{t('exportJson')}</button>}
          </>
        )}
      </div>
      {list && shown.length === 0 && <p className="empty">{t(list.length ? 'libNone' : 'libEmpty')}</p>}
      <ul className="lib">
        {shown.map((q) => (
          <li key={q.id} className="card">
            <p className="lib-q">{q.text}</p>
            <p className="meta">{[q.category && t(`cat_${q.category}`), q.difficulty && t(`dif_${q.difficulty}`), ...q.tags.map((x) => `#${x}`)].filter(Boolean).join(' · ')}</p>
            <Reveal q={q} />
            <div className="row">
              {onUse ? <button type="button" className="primary" onClick={() => onUse(q)}>{t('use')}</button> : (
                <>
                  <button type="button" onClick={() => setEdit(q)}>{t('edit')}</button>
                  <button type="button" onClick={() => run(async () => { await addQuestions([q]); await load(); })}>{t('duplicate')}</button>
                  <ConfirmButton label={t('del')} ask={t('delAsk')} onYes={() => run(async () => { await deleteQuestion(q.id); await load(); say(t('deleted')); })} />
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {edit && (
        <Modal title={t(edit === 'new' ? 'add' : 'edit')} onClose={() => setEdit(null)} wide>
          <QuestionForm withTags initial={edit === 'new' ? null : edit} actions={(read) => (
            <button type="button" className="primary" disabled={busy} onClick={() => run(async () => {
              const q = read();
              if (edit === 'new') await addQuestions([q]); else await updateQuestion(edit.id, q);
              setEdit(null); await load(); say(t('saved'));
            })}>{t('save')}</button>
          )} />
        </Modal>
      )}
    </>
  );
}

function Reveal({ q }: { q: LibraryQuestion }): ReactNode {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div className="reveal">
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{t((open ? 'hideAnswer' : 'showAnswer') as Key)}</button>
      {open && <p><b>{formatNumber(q.answer, q.unit)} {q.unit}</b>{q.explanation && <> {q.explanation}</>}{q.source && <small> {t('source')}: {q.source}</small>}</p>}
    </div>
  );
}

export function LibraryScreen(): ReactNode {
  const { t } = useLang();
  return (
    <main className="library">
      <div className="page-head"><h1>{t('libTitle')}</h1><button type="button" className="quiet" onClick={() => navigate('/')}>{t('back')}</button></div>
      <p className="sub">{t('libSub')}</p>
      <QuestionList />
    </main>
  );
}
