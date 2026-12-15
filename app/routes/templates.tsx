import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';
import { STARTER_TEMPLATES } from '~/utils/constants';

export default function Templates() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', 'Web', 'Mobile', 'Frontend', 'Full-stack', 'Other'];

  const templates = useMemo(
    () =>
      STARTER_TEMPLATES.filter((template) => {
        const text = [template.name, template.label, template.description, ...(template.tags || [])]
          .join(' ')
          .toLowerCase();

        const tags = (template.tags || []).join(' ').toLowerCase();

        const matchesCategory =
          category === 'All' ||
          (category === 'Mobile'
            ? /mobile|expo|android|iphone/.test(tags)
            : category === 'Frontend'
              ? /frontend|react|vue|angular|svelte|astro/.test(tags)
              : category === 'Full-stack'
                ? /fullstack|nextjs|remix/.test(tags)
                : category === 'Web'
                  ? !/mobile|expo/.test(tags)
                  : category === 'Other'
                    ? /presentation|slidev|vanilla/.test(tags)
                    : true);

        return text.includes(query.toLowerCase()) && matchesCategory;
      }),
    [query, category],
  );

  return (
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-page">
        <div className="novaris-page-heading">
          <div>
            <span className="novaris-eyebrow">START FASTER</span>
            <h1>Template library</h1>
            <p>Choose a starting point. Make it yours with the AI workspace.</p>
          </div>
          <Link to="/" className="novaris-primary-button">
            <span className="i-ph:sparkle" /> Build from scratch
          </Link>
        </div>
        <div className="novaris-library-toolbar">
          <label className="novaris-search">
            <span className="i-ph:magnifying-glass" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search frameworks, tags or templates…"
            />
          </label>
          <div className="novaris-filter-row">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={category === item ? 'novaris-filter active' : 'novaris-filter'}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="novaris-template-grid">
          {templates.map((template) => (
            <article key={template.name} className="novaris-template-card">
              <div className="novaris-template-visual">
                <span className={template.icon || 'i-ph:code'} />
                <span className="novaris-template-tag">{template.tags?.[0] || 'Starter'}</span>
              </div>
              <h2>{template.label}</h2>
              <p>{template.description}</p>
              <div className="novaris-template-footer">
                <span>{template.tags?.slice(0, 2).join(' · ') || 'Project starter'}</span>
                <Link to={`/starter?template=${encodeURIComponent(template.name)}`}>
                  Use template <span className="i-ph:arrow-up-right" />
                </Link>
              </div>
            </article>
          ))}
        </div>
        {!templates.length && (
          <div className="novaris-empty-state">
            <span className="i-ph:magnifying-glass" />
            <strong>No matching templates</strong>
            <p>Try a different search or category.</p>
          </div>
        )}
        <p className="novaris-footnote">
          Template contents are imported through the existing GitHub template API. Binary assets are not included in its
          text-based import format.
        </p>
      </main>
    </div>
  );
}
