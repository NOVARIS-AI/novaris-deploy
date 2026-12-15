import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

type Provider = { name: string; displayName?: string; isConfigured: boolean; configMethod: string };
type DbStatus = { configured: boolean; ready: boolean };
type ProjectStatus = { count: number; signedIn: boolean; available: boolean };

const shortcuts = [
  {
    title: 'Open workspace',
    description: 'Describe an idea and build through a natural conversation.',
    href: '/',
    icon: 'i-ph:sparkle',
    action: 'Start building',
  },
  {
    title: 'Explore examples',
    description: 'Study real product patterns and open-source references.',
    href: '/showcase',
    icon: 'i-ph:app-window',
    action: 'Explore library',
  },
  {
    title: 'Explore templates',
    description: 'Start quickly with a framework or project starter.',
    href: '/templates',
    icon: 'i-ph:layout',
    action: 'Browse library',
  },
  {
    title: 'Prepare a release',
    description: 'Review publishing integrations and deployment status.',
    href: '/deployments',
    icon: 'i-ph:rocket-launch',
    action: 'View targets',
  },
];

export default function Dashboard() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [db, setDb] = useState<DbStatus>({ configured: false, ready: false });
  const [projects, setProjects] = useState<ProjectStatus>({ count: 0, signedIn: false, available: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/configured-providers')
        .then((response) =>
          response.ok ? (response.json() as Promise<{ providers?: Provider[] }>) : { providers: [] },
        )
        .catch(() => ({ providers: [] })),
      fetch('/api/novaris/db-status')
        .then((response) =>
          response.ok ? (response.json() as Promise<DbStatus>) : { configured: false, ready: false },
        )
        .catch(() => ({ configured: false, ready: false })),
      fetch('/api/projects', { credentials: 'same-origin' })
        .then(async (response) => {
          if (response.status === 401) {
            return { count: 0, signedIn: false, available: true };
          }

          if (!response.ok) {
            return { count: 0, signedIn: false, available: false };
          }

          const data = (await response.json()) as { projects?: unknown[] };

          return { count: data.projects?.length || 0, signedIn: true, available: true };
        })
        .catch(() => ({ count: 0, signedIn: false, available: false })),
    ]).then(([providerData, dbData, projectData]) => {
      if (!active) {
        return;
      }

      setProviders((providerData.providers || []).filter((provider) => ['Google', 'Groq'].includes(provider.name)));
      setDb(dbData);
      setProjects(projectData);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const configuredCount = providers.filter((provider) => provider.isConfigured).length;

  return (
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-page">
        <div className="novaris-page-heading">
          <div>
            <span className="novaris-eyebrow">YOUR WORKSPACE</span>
            <h1>Build something remarkable.</h1>
            <p>Everything you need to create, refine and ship your next idea.</p>
          </div>
          <Link to="/" viewTransition className="novaris-primary-button">
            <span className="i-ph:plus" /> New project
          </Link>
        </div>
        <section className="novaris-metrics">
          <article className="novaris-metric">
            <span className="novaris-metric-icon">
              <span className="i-ph:brain" />
            </span>
            <span className="novaris-metric-label">AI providers ready</span>
            <strong>{loading ? '—' : configuredCount}</strong>
            <small>Gemini and Groq server configuration</small>
          </article>
          <article className="novaris-metric">
            <span className="novaris-metric-icon">
              <span className="i-ph:database" />
            </span>
            <span className="novaris-metric-label">Project database</span>
            <strong>{loading ? '—' : db.ready ? 'Ready' : db.configured ? 'Migration needed' : 'Not connected'}</strong>
            <small>Cloudflare D1 status</small>
          </article>
          <article className="novaris-metric">
            <span className="novaris-metric-icon">
              <span className="i-ph:folder-open" />
            </span>
            <span className="novaris-metric-label">Saved projects</span>
            <strong>
              {loading ? '—' : projects.signedIn ? projects.count : projects.available ? 'Sign in' : 'Unavailable'}
            </strong>
            <small>
              {projects.signedIn ? 'Projects linked to your NOVARIS ID' : 'Sign in to sync project records'}
            </small>
          </article>
        </section>
        <section className="novaris-section">
          <div className="novaris-section-heading">
            <div>
              <h2>Quick access</h2>
              <p>Pick up where your work needs you.</p>
            </div>
          </div>
          <div className="novaris-shortcut-grid">
            {shortcuts.map((item) => (
              <Link key={item.href} to={item.href} viewTransition className="novaris-shortcut">
                <span className="novaris-shortcut-icon">
                  <span className={item.icon} />
                </span>
                <span className="novaris-shortcut-copy">
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                  <em>
                    {item.action} <span className="i-ph:arrow-up-right" />
                  </em>
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section className="novaris-section">
          <div className="novaris-section-heading">
            <div>
              <h2>AI provider connections</h2>
              <p>Only the NOVARIS production providers are shown here.</p>
            </div>
            <span className="novaris-live-indicator">Live status</span>
          </div>
          <div className="novaris-provider-list">
            {loading ? (
              <p>Checking provider configuration…</p>
            ) : providers.length ? (
              providers.map((provider) => (
                <div key={provider.name} className="novaris-provider-row">
                  <span>{provider.displayName || (provider.name === 'Google' ? 'Gemini' : provider.name)}</span>
                  <span className={provider.isConfigured ? 'novaris-status ready' : 'novaris-status'}>
                    {provider.isConfigured ? 'Ready' : 'Not configured'}
                  </span>
                </div>
              ))
            ) : (
              <p>Provider status is unavailable right now.</p>
            )}
          </div>
        </section>
        <p className="novaris-footnote">
          Your projects run in the browser development environment. NOVARIS platform services run on Cloudflare Workers
          and D1.
        </p>
      </main>
    </div>
  );
}
