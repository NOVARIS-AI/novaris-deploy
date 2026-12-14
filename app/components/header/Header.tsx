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

export function Header() {
  const chat = useStore(chatStore);
  const location = useLocation();
  const { component: Transcript, failed: transcriptFailed } = useStore(transcriptModule);

  return (
    <header className="relative z-30 flex min-h-14 w-full min-w-0 flex-wrap items-center gap-2 border-b border-white/10 bg-[#09090b]/95 px-3 py-2 text-zinc-100 shadow-[0_8px_30px_rgba(0,0,0,.18)] backdrop-blur-xl sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <a href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Novaris Deploy home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white shadow-lg shadow-violet-950/40">N</span>
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-base font-bold tracking-tight text-white sm:text-lg">Novaris</span>
            <span className="text-base font-medium tracking-tight text-zinc-400 sm:text-lg">Deploy</span>
          </span>
        </a>
      </div>
      <nav aria-label="Main navigation" className="order-3 flex w-full min-w-0 items-center gap-1 overflow-x-auto pb-0.5 text-xs sm:order-none sm:ml-auto sm:w-auto sm:pb-0 sm:text-sm">
        {[
          { href: '/', label: 'Workspace' },
          { href: '/dashboard', label: 'Dashboard' },
          { href: '/templates', label: 'Templates' },
          { href: '/deployments', label: 'Deployments' },
          { href: '/account', label: 'Account' },
        ].map((item) => {
          const active = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 rounded-lg px-3 py-2 transition ${active ? 'bg-violet-500/15 text-violet-200 ring-1 ring-inset ring-violet-400/20' : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'}`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
      <a href="/deployments" className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-500 sm:ml-2 sm:px-4 sm:text-sm">
        <span className="i-ph:rocket-launch" /> Publish
      </a>
      {chat.started && (
        <>
          <span className="hidden min-w-0 flex-1 truncate px-2 text-center text-sm text-zinc-300 lg:block">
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
    </header>
  );
}
