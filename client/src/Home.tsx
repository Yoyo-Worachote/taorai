import { useState, type FormEvent, type ReactNode } from 'react';
import { NAME_MAX } from '../../shared/types.ts';
import { createRoom, joinRoom } from './net.ts';
import { useLang, type Key } from './i18n.ts';
import { Field, LangSwitch, Logo, Modal, navigate, useAction } from './ui.tsx';

const savedName = (): string => localStorage.getItem('taorai.name') ?? '';
const keepName = (n: string): void => localStorage.setItem('taorai.name', n);

export function Home(): ReactNode {
  const { t } = useLang();
  const [open, setOpen] = useState<'create' | 'join' | 'how' | null>(null);
  const close = (): void => setOpen(null);
  return (
    <main className="home">
      <div className="home-top"><LangSwitch /></div>
      <div className="hero">
        <h1><Logo /></h1>
        <p className="lead">{t('tagline')}</p>
        <div className="hero-actions">
          <button type="button" className="primary big" onClick={() => setOpen('create')}>{t('create')}</button>
          <button type="button" className="big" onClick={() => setOpen('join')}>{t('join')}</button>
        </div>
        <div className="row center">
          <button type="button" className="quiet" onClick={() => setOpen('how')}>{t('howTo')}</button>
          <button type="button" className="quiet" onClick={() => navigate('/library')}>{t('library')}</button>
        </div>
      </div>
      <div className="hero-tape" aria-hidden="true">
        {[['?', ''], ['10', 'c0'], ['25', 'c1'], ['40', 'c3 hit'], ['75', 'c2'], ['100', 'c4']].map(([n, c]) => <span key={n} className={c}>{n}</span>)}
      </div>
      {open === 'create' && <Modal title={t('create')} onClose={close}><CreateForm /></Modal>}
      {open === 'join' && <Modal title={t('join')} onClose={close}><JoinForm /></Modal>}
      {open === 'how' && <HowTo onClose={close} />}
    </main>
  );
}

function CreateForm(): ReactNode {
  const { t, lang } = useLang();
  const [name, setName] = useState(savedName);
  const [busy, run] = useAction();
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    run(async () => { keepName(name.trim()); navigate(`/r/${await createRoom(name, { language: lang })}`); });
  };
  return (
    <form onSubmit={submit}>
      <Field label={t('yourName')}><input autoFocus required maxLength={NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" /></Field>
      <button className="primary wide-btn" disabled={busy}>{t('create')}</button>
    </form>
  );
}

export function JoinForm({ code: fixed }: { code?: string }): ReactNode {
  const { t } = useLang();
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(fixed ?? '');
  const [busy, run] = useAction();
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    run(async () => { keepName(name.trim()); navigate(`/r/${await joinRoom(code, name)}`); });
  };
  return (
    <form onSubmit={submit}>
      {!fixed && <Field label={t('roomCode')}><input autoFocus required className="code-input" maxLength={5} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} autoCapitalize="characters" autoComplete="off" spellCheck={false} /></Field>}
      <Field label={t('yourName')}><input autoFocus={!!fixed} required maxLength={NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" /></Field>
      <button className="primary wide-btn" disabled={busy}>{t('join')}</button>
    </form>
  );
}

export function HowTo({ onClose }: { onClose: () => void }): ReactNode {
  const { t } = useLang();
  return (
    <Modal title={t('howTo')} onClose={onClose} wide>
      <ol className="how">{[1, 2, 3, 4, 5].map((n) => <li key={n}><h3>{t(`how${n}t` as Key)}</h3><p>{t(`how${n}` as Key)}</p></li>)}</ol>
    </Modal>
  );
}
