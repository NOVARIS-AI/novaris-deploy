import { useStore } from '@nanostores/react';
import { lazy, Suspense } from 'react';
import { Link, useLocation } from 'react-router';
import { ClientOnly } from 'remix-utils/client-only';
import { transcriptModule } from '~/components/chat/load-transcript';
import { ChatDescription } from '~/lib/persistence/ChatDescription.client';
import { chatStore } from '~/lib/stores/chat';

const HeaderActionButtons = lazy(() =>
  import('./HeaderActionButtons.client').then((module) => ({ default: module.HeaderActionButtons })),
);

const navigation = [
  { href: '/', label: 'Workspace', icon: 'i-ph:terminal-window' },
  { href: '/dashboard', label: 'Overview', icon: 'i-ph:squares-four' },
  { href: '/showcase', label: 'Examples', icon: 'i-ph:app-window' },
  { href: '/templates', label: 'Templates', icon: 'i-ph:layout' },
  { href: '/deployments', label: 'Deployments', icon: 'i-ph:cloud-arrow-up' },
];

export function Header() {
  const chat = useStore(chatStore);
  const location = useLocation();
  const { component: Transcript, failed: transcriptFailed } = useStore(transcriptModule);

  return (
    <header className="novaris-topbar">
      <Link to="/" viewTransition className="novaris-brand" aria-label="NOVARIS Deploy home">
        <span className="novaris-brand-mark">N</span>
        <span className="novaris-brand-lockup">
          <span className="novaris-brand-name">NOVARIS</span>
          <span className="novaris-brand-product">DEPLOY</span>
        </span>
      </Link>
      <div className="novaris-header-divider" aria-hidden="true" />
      <nav className="novaris-nav" aria-label="Main navigation">
        {navigation.map((item) => {
          const active =
            item.href === '/'
              ? location.pathname === '/' || location.pathname.startsWith('/chat/')
              : location.pathname === item.href || location.pathname.startsWith(item.href + '/');

          return (
            <Link
              key={item.href}
              to={item.href}
              viewTransition
              aria-current={active ? 'page' : undefined}
              className={active ? 'novaris-nav-link active' : 'novaris-nav-link'}
            >
              <span className={item.icon} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="novaris-topbar-actions">
        {chat.started && (
          <>
            <span className="novaris-project-title">
              <ClientOnly>{() => <ChatDescription />}</ClientOnly>
            </span>
            {(Transcript || transcriptFailed) && (
              <ClientOnly>
                {() => (
                  <Suspense fallback={null}>
                    <HeaderActionButtons chatStarted={chat.started} />
                  </Suspense>
                )}
              </ClientOnly>
            )}
          </>
        )}
        <span className="novaris-cloud-status">
          <span /> Cloud ready
        </span>
        <Link to="/settings" viewTransition className="novaris-account-link" aria-label="Settings">
          <span className="i-ph:gear-six" /> Settings
        </Link>
        <Link to="/account" viewTransition className="novaris-account-link novaris-account-profile">
          <span className="i-ph:user-circle" /> Account
        </Link>
        <Link to="/deployments" viewTransition className="novaris-publish">
          <span className="i-ph:arrow-up-right" /> Deploy
        </Link>
      </div>
    </header>
  );
}
