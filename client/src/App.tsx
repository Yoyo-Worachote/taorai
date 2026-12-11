import { useEffect, useState, type ReactNode } from 'react';
import { Home, HowTo, JoinForm } from './Home.tsx';
import { LibraryScreen } from './Library.tsx';
import { Room } from './Game.tsx';
import { enterRoom, hasSeat, leaveForGood, leaveLocally, useNet } from './net.ts';
import { useLang, type Key } from './i18n.ts';
import { ConfirmButton, LangSwitch, Logo, Toast, navigate, usePath } from './ui.tsx';

export function App(): ReactNode {
  const path = usePath();
  const code = /^\/r\/([A-Za-z0-9]{1,10})\/?$/.exec(path)?.[1]?.toUpperCase() ?? null;
  useEffect(() => { if (code) enterRoom(code); else leaveLocally(); }, [code]);
  return (
    <>
      {code ? <RoomPage key={code} code={code} /> : path === '/library' ? <><TopBar /><LibraryScreen /></> : <Home />}
      <Toast />
    </>
  );
}

function TopBar({ room }: { room?: string }): ReactNode {
  const { t } = useLang();
  const [help, setHelp] = useState(false);
  return (
    <header className="topbar">
      <button type="button" className="logo-link" aria-label={t('home')} onClick={() => navigate('/')}><Logo small /></button>
      {room && <span className="topbar-code">{room}</span>}
      <nav>
        <button type="button" className="quiet" onClick={() => setHelp(true)}>{t('howTo')}</button>
        {room && <ConfirmButton label={t('leave')} ask={t('leaveAsk')} onYes={() => void leaveForGood().then(() => navigate('/'))} />}
        <LangSwitch />
      </nav>
      {help && <HowTo onClose={() => setHelp(false)} />}
    </header>
  );
}

function RoomPage({ code }: { code: string }): ReactNode {
  const { t } = useLang();
  const { view, status, lost } = useNet();
  if (view?.code === code) {
    return (
      <>
        <TopBar room={code} />
        {status === 'retrying' && <div className="banner" role="alert">{t('reconnecting')}</div>}
        <Room view={view} />
      </>
    );
  }
  if (!lost && hasSeat(code)) return <><TopBar /><main className="narrow"><p className="lead" role="status">{t('connecting')}</p></main></>;
  return (
    <>
      <TopBar />
      <main className="narrow">
        {lost && <p className="note" role="alert">{t(`lost_${lost}` as Key)}</p>}
        {lost !== 'expired' && lost !== 'missing'
          ? <section className="card"><h1>{t('joinThis', { code })}</h1><JoinForm code={code} /></section>
          : <button type="button" className="primary" onClick={() => navigate('/')}>{t('home')}</button>}
      </main>
    </>
  );
}
