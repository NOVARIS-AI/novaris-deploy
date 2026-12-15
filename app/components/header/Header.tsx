import { useStore } from '@nanostores/react';
import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router';
import { ClientOnly } from 'remix-utils/client-only';
import { transcriptModule } from '~/components/chat/load-transcript';
import { ChatDescription } from '~/lib/persistence/ChatDescription.client';
import { chatStore } from '~/lib/stores/chat';

const HeaderActionButtons = lazy(() =>
  import('./HeaderActionButtons.client').then((module) => ({ default: module.HeaderActionButtons })),
);

const navigation = [
  { href: '/', label: 'Workspace', icon: 'i-ph:squares-four' },
  { href: '/dashboard', label: 'Overview', icon: 'i-ph:chart-pie-slice' },
  { href: '/templates', label: 'Templates', icon: 'i-ph:stack' },
  { href: '/deployments', label: 'Deployments', icon: 'i-ph:rocket-launch' },
];

export function Header() {
  const chat = useStore(chatStore);
  const location = useLocation();
  const { component: Transcript, failed: transcriptFailed } = useStore(transcriptModule);

  return (
    <header className="novaris-topbar">
      <a href="/" className="novaris-brand" aria-label="Novaris Deploy home">
        <span className="novaris-brand-mark">N</span>
        <span className="novaris-brand-name">novaris<span>deploy</span></span>
      </a>
      <nav className="novaris-nav" aria-label="Main navigation">
        {navigation.map((item) => {
          const active = item.href === '/' ? location.pathname === '/' || location.pathname.startsWith('/chat/') : location.pathname === item.href || location.pathname.startsWith(item.href + '/');
          return (
            <a key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={active ? 'novaris-nav-link active' : 'novaris-nav-link'}>
              <span className={item.icon} aria-hidden="true" />{item.label}
            </a>
          );
        })}
      </nav>
      <div className="novaris-topbar-actions">
        {chat.started && (
          <>
            <span className="novaris-project-title"><ClientOnly>{() => <ChatDescription />}</ClientOnly></span>
            {(Transcript || transcriptFailed) && <ClientOnly>{() => <Suspense fallback={null}><HeaderActionButtons chatStarted={chat.started} /></Suspense>}</ClientOnly>}
          </>
        )}
        <a href="/account" className="novaris-account-link"><span className="i-ph:user-circle" /> Account</a>
        <a href="/deployments" className="novaris-publish"><span className="i-ph:arrow-up-right" /> Publish</a>
      </div>
    </header>
  );
}
