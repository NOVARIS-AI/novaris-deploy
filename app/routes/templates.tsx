import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';
import { STARTER_TEMPLATES } from '~/utils/constants';

export default function Templates() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', 'Web', 'Mobile', 'Frontend', 'Full-stack', 'Other'];
  const templates = useMemo(() => STARTER_TEMPLATES.filter((template) => {
    const text = [template.name, template.label, template.description, ...(template.tags || [])].join(' ').toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const tags = (template.tags || []).join(' ').toLowerCase();
    const matchesCategory = category === 'All' || (category === 'Mobile' ? /mobile|expo|android|iphone/.test(tags) : category === 'Frontend' ? /frontend|react|vue|angular|svelte|astro/.test(tags) : category === 'Full-stack' ? /fullstack|nextjs|remix/.test(tags) : category === 'Web' ? !/mobile|expo/.test(tags) : category === 'Other' ? /presentation|slidev|vanilla/.test(tags) : true);
    return matchesQuery && matchesCategory;
  }), [query, category]);

  return <><Header /><main className="min-h-full overflow-y-auto bg-bolt-elements-background-depth-1 text-bolt-elements-textPrimary"><div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-12">
    <Link to="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm text-bolt-elements-textSecondary hover:text-accent-500"><span className="i-ph:arrow-left" /> Control center</Link>
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-500">Novaris Deploy / Templates</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Starter library</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-bolt-elements-textSecondary">Choose a framework starter and open it in the existing AI workspace. Templates are sourced from their configured public GitHub repositories.</p>
    <div className="mt-6 flex flex-col gap-3 sm:flex-row"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search frameworks, tags or templates…" className="min-w-0 flex-1 rounded-lg border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 px-4 py-3 text-sm outline-none focus:border-accent-500" /><div className="flex flex-wrap gap-2">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={category === item ? 'rounded-lg bg-accent-500 px-3 py-2 text-xs font-semibold text-white' : 'rounded-lg border border-bolt-elements-borderColor px-3 py-2 text-xs text-bolt-elements-textSecondary hover:border-accent-500'}>{item}</button>)}</div></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{templates.map((template) => <article key={template.name} className="flex min-h-48 flex-col rounded-xl border border-bolt-elements-borderColor bg-bolt-elements-background-depth-2 p-5"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/10 text-2xl text-accent-500"><span className={template.icon || 'i-ph:code'} /></span><span className="text-xs text-bolt-elements-textTertiary">{template.tags?.[0] || 'Starter'}</span></div><h2 className="mt-4 font-semibold">{template.label}</h2><p className="mt-2 flex-1 text-sm leading-5 text-bolt-elements-textSecondary">{template.description}</p><Link to={`/starter?template=${encodeURIComponent(template.name)}`} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-accent-500 px-3 py-2.5 text-sm font-semibold text-white hover:opacity-90">Use template <span className="i-ph:arrow-right" /></Link></article>)}</div>
    {!templates.length && <p className="mt-10 text-center text-sm text-bolt-elements-textSecondary">No templates match that search. Try another term.</p>}
    <p className="mt-8 text-xs text-bolt-elements-textTertiary">Template contents are fetched by the existing GitHub template API. Binary assets are intentionally excluded from its text-based import format.</p>
  </div></main></>;
}
