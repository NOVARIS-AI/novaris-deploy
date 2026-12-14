import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

type Provider = { name: string; isConfigured: boolean; configMethod: string };
type DbStatus = { configured: boolean; ready: boolean };

const tools = [
  { title: 'AI workspace', description: 'Build and edit applications with your selected AI provider.', href: '/', icon: 'i-ph:chat-circle-dots' },
  { title: 'Template library', description: 'Start from a framework template instead of a blank project.', href: '/templates', icon: 'i-ph:stack' },
  { title: 'Git & repositories', description: 'Connect repositories and manage source control.', href: '/git', icon: 'i-ph:git-branch' },
  { title: 'Deployment center', description: 'Review supported deployment targets and connection requirements.', href: '/deployments', icon: 'i-ph:rocket-launch' },
];

export default function Dashboard() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [db, setDb] = useState<DbStatus>({ configured: false, ready: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/configured-providers').then((r) => r.ok ? r.json() as Promise<{ providers?: Provider[] }> : { providers: [] }).catch(() => ({ providers: [] })),
      fetch('/api/novaris/db-status').then((r) => r.ok ? r.json() as Promise<DbStatus> : { configured: false, ready: false }).catch(() => ({ configured: false, ready: false })),
    ]).then(([providerData, dbData]) => {
      if (!active) return;
      setProviders(providerData.providers || []);
      setDb(dbData);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const configuredCount = providers.filter((provider) => provider.isConfigured).length;

  return (
    <><Header /><main className="min-h-full overflow-y-auto bg-bolt-elements-background-depth-1 text-bolt-elements-textPrimary">
      <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-500">Novaris Deploy / Control center</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Your build operations, in one place.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-bolt-elements-textSecondary">Create projects in the workspace, choose a starter, connect your tools and deploy when your preview is ready.</p>
          </div>
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"><span className="i-ph:plus-bold" /> New project</Link>
        </div>

        <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5">
            <div className="flex items-center justify-between"><span className="text-sm text-bolt-elements-textSecondary">AI providers ready</span><span className="i-ph:brain text-xl text-accent-500" /></div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">{loading ? '—' : configuredCount}</p>
            <p className="mt-1 text-xs text-bolt-elements-textTertiary">Detected from server environment settings</p>
          </div>
          <div className="rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5">
            <div className="flex items-center justify-between"><span className="text-sm text-bolt-elements-textSecondary">Project database</span><span className="i-ph:database text-xl text-accent-500" /></div>
            <p className="mt-3 text-3xl font-semibold">{loading ? '—' : db.ready ? 'Ready' : db.configured ? 'Needs migration' : 'Not connected'}</p>
            <p className="mt-1 text-xs text-bolt-elements-textTertiary">Cloudflare D1 connection status</p>
          </div>
          <div className="rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5">
            <div className="flex items-center justify-between"><span className="text-sm text-bolt-elements-textSecondary">Deployment targets</span><span className="i-ph:cloud-arrow-up text-xl text-accent-500" /></div>
            <p className="mt-3 text-3xl font-semibold">4</p>
            <p className="mt-1 text-xs text-bolt-elements-textTertiary">GitHub, GitLab, Netlify and Vercel</p>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between"><div><h2 className="text-lg font-semibold">Workspace shortcuts</h2><p className="mt-1 text-sm text-bolt-elements-textSecondary">Jump directly into the tools you need.</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => <Link key={tool.href} to={tool.href} className="group flex gap-4 rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5 transition-colors hover:border-accent-500/60">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-500/10 text-xl text-accent-500"><span className={tool.icon} /></span>
              <span className="min-w-0"><span className="block font-semibold group-hover:text-accent-500">{tool.title}</span><span className="mt-1 block text-sm leading-5 text-bolt-elements-textSecondary">{tool.description}</span></span>
              <span className="i-ph:arrow-up-right ml-auto shrink-0 text-bolt-elements-textTertiary" />
            </Link>)}
          </div>
        </section>

        <section className="mt-10 rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5">
          <div className="flex items-center gap-2"><span className="i-ph:plug text-lg text-accent-500" /><h2 className="font-semibold">Provider configuration</h2></div>
          <p className="mt-1 text-sm text-bolt-elements-textSecondary">This list reports providers detected through server environment variables. User-saved provider keys remain managed in Settings.</p>
          {loading ? <p className="mt-4 text-sm text-bolt-elements-textTertiary">Checking provider configuration…</p> : providers.length ? <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{providers.map((provider) => <div key={provider.name} className="flex items-center justify-between rounded-lg bg-bolt-elements-background-depth-3 px-3 py-2.5"><span className="truncate text-sm">{provider.name}</span><span className={provider.isConfigured ? 'text-xs text-green-500' : 'text-xs text-bolt-elements-textTertiary'}>{provider.isConfigured ? 'Configured' : 'Not configured'}</span></div>)}</div> : <p className="mt-4 text-sm text-bolt-elements-textTertiary">Provider status is unavailable right now.</p>}
        </section>
        <p className="mt-8 text-xs text-bolt-elements-textTertiary">Novaris Deploy is built on the Bolt.diy project runtime. Projects currently run in the browser WebContainer; the Cloudflare Worker serves the platform APIs.</p>
      </div>
    </main></>
  );
}
