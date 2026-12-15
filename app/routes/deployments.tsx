import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

const targets = [
  { name: 'GitHub', detail: 'Publish generated project files to a repository.', icon: 'i-ph:github-logo', setup: 'Connect GitHub in Settings → Integrations.', state: 'Repository publishing', kind: 'Source control' },
  { name: 'GitLab', detail: 'Create or update a GitLab project from your workspace.', icon: 'i-ph:gitlab-logo', setup: 'Connect GitLab in Settings → Integrations.', state: 'Repository publishing', kind: 'Source control' },
  { name: 'Netlify', detail: 'Create a site and upload the current project build.', icon: 'i-ph:cloud-arrow-up', setup: 'Add your Netlify access token in Settings.', state: 'Hosted deployment', kind: 'Hosting' },
  { name: 'Vercel', detail: 'Create a Vercel project and deploy framework-aware files.', icon: 'i-ph:triangle', setup: 'Add your Vercel access token in Settings.', state: 'Hosted deployment', kind: 'Hosting' },
];

export default function Deployments() {
  return <div className="novaris-app-shell"><Header /><main className="novaris-page">
    <div className="novaris-page-heading"><div><span className="novaris-eyebrow">SHIP YOUR WORK</span><h1>Deployment center</h1><p>Choose where your project goes when it's ready to leave the workspace.</p></div><Link to="/" className="novaris-primary-button"><span className="i-ph:arrow-left" /> Back to workspace</Link></div>
    <section className="novaris-deploy-grid">{targets.map((target) => <article key={target.name} className="novaris-deploy-card"><div className="novaris-deploy-card-top"><span className="novaris-deploy-icon"><span className={target.icon} /></span><span className="novaris-template-tag">{target.kind}</span></div><h2>{target.name}</h2><p>{target.detail}</p><div className="novaris-deploy-state"><span className="i-ph:info" />{target.state}</div><div className="novaris-deploy-setup">{target.setup}</div><Link to="/" className="novaris-card-link">Open workspace <span className="i-ph:arrow-up-right" /></Link></article>)}</section>
    <section className="novaris-cloudflare-note"><span className="i-ph:cloud" /><div><h2>Cloudflare project hosting</h2><p>Cloudflare powers the Novaris Deploy platform runtime. A dedicated user-project deployment adapter is still required before direct Cloudflare publishing can be offered here.</p></div><span className="novaris-status">In development</span></section>
  </main></div>;
}
