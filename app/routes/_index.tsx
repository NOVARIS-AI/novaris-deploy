import type { MetaFunction } from 'react-router';
import { Outlet } from 'react-router';
import { Header } from '~/components/header/Header';
import { FirstRunOnboarding } from '~/components/onboarding/FirstRunOnboarding';
import BackgroundRays from '~/components/ui/BackgroundRays';

export const meta: MetaFunction = () => [
  { title: 'NOVARIS Deploy' },
  {
    name: 'description',
    content: 'NOVARIS Deploy — an AI-powered software development and deployment workspace.',
  },
];

/**
 * Shared shell for new and saved conversations. The child route owns the
 * conversation lifecycle so / and /chat/:id use the same chat experience.
 */
export default function Index() {
  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#09090b]">
      <BackgroundRays />
      <Header />
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </main>
      <FirstRunOnboarding />
    </div>
  );
}
