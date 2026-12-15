import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

type Provider = { name: string; isConfigured: boolean; configMethod: string };
type DbStatus = { configured: boolean; ready: boolean };

const shortcuts = [
  { title: 'Open workspace', description: 'Build something new with your AI coding agent.', href: '/', icon: 'i-ph:sparkle', action: 'Start building' },
  { title: 'Explore templates', description: 'Start quickly with a framework or project starter.', href: '/templates', icon: 'i-ph:layout', action: 'Browse library' },
  { title: 'Connect a repository', description: 'Bring your codebase into the development flow.', href: '/git', icon: 'i-ph:git-branch', action: 'Open Git' },
  { title: 'Prepare a release', description: 'Review available publishing and deployment targets.', href: '/deployments', icon: 'i-ph:rocket-launch', action: 'View targets' },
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
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-page">
        <div className="novaris-page-heading">
          <div><span className="novaris-eyebrow">YOUR WORKSPACE</span><h1>Build something remarkable.</h1><p>Everything you need to create, refine and ship your next idea.</p></div>
          <Link to="/" className="novaris-primary-button"><span className="i-ph:plus" /> New project</Link>
        </div>
        <section className="novaris-metrics">
          <article className="novaris-metric"><span className="novaris-metric-icon"><span className="i-ph:brain" /></span><span className="novaris-metric-label">AI providers ready</span><strong>{loading ? '—' : configuredCount}</strong><small>Detected from server configuration</small></article>
          <article className="novaris-metric"><span className="novaris-metric-icon"><span className="i-ph:database" /></span><span className="novaris-metric-label">Project database</span><strong>{loading ? '—' : db.ready ? 'Ready' : db.configured ? 'Migration needed' : 'Not connected'}</strong><small>Cloudflare D1 status</small></article>
          <article className="novaris-metric"><span className="novaris-metric-icon"><span className="i-ph:cloud-arrow-up" /></span><span className="novaris-metric-label">Connected destinations</span><strong>4</strong><small>GitHub · GitLab · Netlify · Vercel</small></article>
        </section>
        <section className="novaris-section">
          <div className="novaris-section-heading"><div><h2>Quick access</h2><p>Pick up where your work needs you.</p></div></div>
          <div className="novaris-shortcut-grid">{shortcuts.map((item) => <Link key={item.href} to={item.href} className="novaris-shortcut"><span className="novaris-shortcut-icon"><span className={item.icon} /></span><span className="novaris-shortcut-copy"><strong>{item.title}</strong><small>{item.description}</small><em>{item.action} <span className="i-ph:arrow-up-right" /></em></span></Link>)}</div>
        </section>
        <section className="novaris-section">
          <div className="novaris-section-heading"><div><h2>Provider connections</h2><p>Server-side providers available to the workspace.</p></div><span className="novaris-live-indicator">Live status</span></div>
          <div className="novaris-provider-list">{loading ? <p>Checking provider configuration…</p> : providers.length ? providers.map((provider) => <div key={provider.name} className="novaris-provider-row"><span>{provider.name}</span><span className={provider.isConfigured ? 'novaris-status ready' : 'novaris-status'}>{provider.isConfigured ? 'Ready' : 'Not configured'}</span></div>) : <p>Provider status is unavailable right now.</p>}</div>
        </section>
        <p className="novaris-footnote">Your projects run in the browser development environment. Novaris Deploy's Cloudflare Worker powers platform services.</p>
      </main>
    </div>
  );
}
