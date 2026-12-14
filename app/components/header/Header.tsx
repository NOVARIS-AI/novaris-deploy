import { useStore } from '@nanostores/react';
import { lazy, Suspense } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { transcriptModule } from '~/components/chat/load-transcript';
import { ChatDescription } from '~/lib/persistence/ChatDescription.client';
import { chatStore } from '~/lib/stores/chat';
import { classNames } from '~/utils/classNames';

const HeaderActionButtons = lazy(() =>
  import('./HeaderActionButtons.client').then((module) => ({ default: module.HeaderActionButtons })),
);

export function Header() {
  const chat = useStore(chatStore);
  const { component: Transcript, failed: transcriptFailed } = useStore(transcriptModule);

  return (
    <header
      className={classNames('flex items-center px-4 border-b h-[var(--header-height)]', {
        'border-transparent': !chat.started,
        'border-bolt-elements-borderColor': chat.started,
      })}
    >
      <div className="flex items-center gap-2 z-logo text-bolt-elements-textPrimary cursor-pointer">
        <div className="i-ph:sidebar-simple-duotone text-xl" />
        <a href="/" className="text-2xl font-semibold text-accent flex items-center">
          <span className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white text-sm font-bold shadow-sm">N</span>
            <span className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold tracking-tight">Novaris</span>
              <span className="text-lg font-medium tracking-tight opacity-75">Deploy</span>
            </span>
          </span>
        </a>
      </div>
      <nav className="ml-auto flex items-center gap-2 pr-2 text-sm">
        <a href="/dashboard" className="rounded-md px-3 py-2 text-bolt-elements-textSecondary transition-colors hover:bg-bolt-elements-background-depth-2 hover:text-accent-500">Console</a>
        <a href="/templates" className="hidden rounded-md px-3 py-2 text-bolt-elements-textSecondary transition-colors hover:bg-bolt-elements-background-depth-2 hover:text-accent-500 sm:inline-flex">Templates</a>
      </nav>
      {chat.started && ( // Display ChatDescription and HeaderActionButtons only when the chat has started.
        <>
          <span className="flex-1 px-4 truncate text-center text-bolt-elements-textPrimary">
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
