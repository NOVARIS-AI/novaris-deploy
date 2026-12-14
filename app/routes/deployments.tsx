import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

const targets = [
  { name: 'GitHub', detail: 'Publish generated project files to a repository.', icon: 'i-ph:github-logo', setup: 'Connect GitHub in Settings → Integrations.', state: 'Repository publishing' },
  { name: 'GitLab', detail: 'Create or update a GitLab project from your workspace.', icon: 'i-ph:gitlab-logo', setup: 'Connect GitLab in Settings → Integrations.', state: 'Repository publishing' },
  { name: 'Netlify', detail: 'Create a site and upload the current project build.', icon: 'i-ph:cloud-arrow-up', setup: 'Add your Netlify access token in Settings.', state: 'Hosted deployment' },
  { name: 'Vercel', detail: 'Create a Vercel project and deploy framework-aware files.', icon: 'i-ph:triangle', setup: 'Add your Vercel access token in Settings.', state: 'Hosted deployment' },
];

export default function Deployments() {
  return <><Header /><main className="min-h-full overflow-y-auto bg-bolt-elements-background-depth-1 text-bolt-elements-textPrimary"><div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
    <Link to="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm text-bolt-elements-textSecondary hover:text-accent-500"><span className="i-ph:arrow-left" /> Control center</Link>
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-500">Novaris Deploy / Delivery</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Deployment center</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-bolt-elements-textSecondary">Choose a delivery target from the project workspace. A generated project preview must be ready before the Deploy menu becomes available.</p>
    <div className="mt-7 grid gap-3 sm:grid-cols-2">{targets.map((target) => <article key={target.name} className="rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-500/10 text-xl text-accent-500"><span className={target.icon} /></span><div><h2 className="font-semibold">{target.name}</h2><p className="text-xs text-bolt-elements-textTertiary">{target.state}</p></div></div><p className="mt-4 text-sm leading-5 text-bolt-elements-textSecondary">{target.detail}</p><p className="mt-3 rounded-lg bg-bolt-elements-background-depth-3 p-3 text-xs text-bolt-elements-textSecondary">{target.setup}</p><Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent-500 hover:underline">Open workspace <span className="i-ph:arrow-up-right" /></Link></article>)}</div>
    <div className="mt-7 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5"><h2 className="font-semibold">Cloudflare deployment</h2><p className="mt-2 text-sm leading-6 text-bolt-elements-textSecondary">Cloudflare is the planned native hosting target. The current repository has a Cloudflare Worker platform runtime, but it does not yet have a separate user-project deployment adapter. That requires an account ID, API token with the correct Pages/Workers permissions, and a deployment flow that safely handles project files.</p></div>
  </div></main></>;
}
