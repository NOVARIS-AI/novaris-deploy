import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

type IntegrationStatus = 'checking' | 'connected' | 'needs-setup' | 'unavailable';

const integrations = [
  {
    name: 'GitHub',
    detail: 'Connect a repository and publish generated project files to your source control account.',
    icon: 'i-ph:github-logo',
    kind: 'Source control',
    endpoint: '/api/github-user',
  },
  {
    name: 'Netlify',
    detail: 'Use the existing Netlify integration to publish a built site to your hosting account.',
    icon: 'i-ph:cloud-arrow-up',
    kind: 'Hosting',
    endpoint: '/api/netlify-user',
  },
];

export default function Deployments() {
  const [statuses, setStatuses] = useState<Record<string, IntegrationStatus>>({
    GitHub: 'checking',
    Netlify: 'checking',
  });

  const [cloudStatus, setCloudStatus] = useState<IntegrationStatus>('checking');

  useEffect(() => {
    let active = true;
    Promise.all([
      ...integrations.map(async (integration) => {
        try {
          const response = await fetch(integration.endpoint, { credentials: 'same-origin' });
          return [
            integration.name,
            response.ok ? 'connected' : response.status === 401 ? 'needs-setup' : 'unavailable',
          ] as const;
        } catch {
          return [integration.name, 'unavailable'] as const;
        }
      }),
      fetch('/api/health')
        .then((response) => (response.ok ? ('connected' as const) : ('unavailable' as const)))
        .catch(() => 'unavailable' as const),
    ]).then((results) => {
      if (!active) {
        return;
      }

      const next: Record<string, IntegrationStatus> = {};

      for (const result of results.slice(0, integrations.length)) {
        next[result[0]] = result[1] as IntegrationStatus;
      }
      setStatuses(next);
      setCloudStatus(results[results.length - 1] as IntegrationStatus);
    });

    return () => {
      active = false;
    };
  }, []);

  const label = (status: IntegrationStatus) =>
    ({
      checking: 'Checking…',
      connected: 'Connected',
      'needs-setup': 'Needs setup',
      unavailable: 'Status unavailable',
    })[status];

  return (
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-page">
        <div className="novaris-page-heading">
          <div>
            <span className="novaris-eyebrow">SHIP YOUR WORK</span>
            <h1>Deployment center</h1>
            <p>Review your connected services and the current state of NOVARIS hosting.</p>
          </div>
          <Link to="/" viewTransition className="novaris-primary-button">
            <span className="i-ph:arrow-left" /> Back to workspace
          </Link>
        </div>
        <section className="novaris-deploy-grid">
          {integrations.map((integration) => {
            const status = statuses[integration.name] || 'unavailable';
            return (
              <article key={integration.name} className="novaris-deploy-card">
                <div className="novaris-deploy-card-top">
                  <span className="novaris-deploy-icon">
                    <span className={integration.icon} />
                  </span>
                  <span className="novaris-template-tag">{integration.kind}</span>
                </div>
                <h2>{integration.name}</h2>
                <p>{integration.detail}</p>
                <div className="novaris-deploy-state">
                  <span className="i-ph:activity" />
                  {label(status)}
                </div>
                <div className="novaris-deploy-setup">
                  {status === 'connected'
                    ? 'The account endpoint responded successfully.'
                    : 'Open settings to review the integration credentials and permissions.'}
                </div>
                <Link to="/settings" viewTransition className="novaris-card-link">
                  Manage connection <span className="i-ph:arrow-up-right" />
                </Link>
              </article>
            );
          })}
        </section>
        <section className="novaris-cloudflare-note">
          <span className="i-ph:cloud" />
          <div>
            <h2>Cloudflare platform runtime</h2>
            <p>
              NOVARIS Deploy itself is served through Cloudflare, and its platform health endpoint is{' '}
              {label(cloudStatus).toLowerCase()}. Publishing each user's generated application to Cloudflare Pages is
              not enabled yet; it requires a separate publishing adapter and securely configured runtime credentials.
            </p>
          </div>
          <span className={cloudStatus === 'connected' ? 'novaris-status ready' : 'novaris-status'}>
            {label(cloudStatus)}
          </span>
        </section>
        <section className="novaris-cloudflare-note">
          <span className="i-ph:git-branch" />
          <div>
            <h2>GitLab and additional destinations</h2>
            <p>
              GitLab project APIs remain in the codebase. We will expose their connection state here after adding a
              reliable account-level health check. Other hosting destinations are intentionally not advertised as ready
              until their end-to-end publishing flow is verified.
            </p>
          </div>
          <Link to="/settings" viewTransition className="novaris-card-link">
            Open integrations <span className="i-ph:arrow-up-right" />
          </Link>
        </section>
      </main>
    </div>
  );
}
