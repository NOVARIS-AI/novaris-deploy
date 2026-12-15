import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

const productReferences = [
  {
    name: 'Linear',
    category: 'Project management',
    description: 'A focused issue tracker with keyboard-first navigation, command menus and clean project views.',
    url: 'https://linear.app',
    build: 'Issue tracker, team workspace, roadmap and activity feed',
  },
  {
    name: 'Stripe',
    category: 'Payments & commerce',
    description: 'A polished developer-facing product with clear dashboards, onboarding and transaction workflows.',
    url: 'https://stripe.com',
    build: 'Billing dashboard, subscription management and checkout UI',
  },
  {
    name: 'Supabase',
    category: 'Backend platform',
    description: 'A developer platform organized around projects, databases, authentication, storage and logs.',
    url: 'https://supabase.com',
    build: 'Admin console, database explorer and auth management screens',
  },
  {
    name: 'Notion',
    category: 'Knowledge workspace',
    description: 'Flexible documents, nested navigation, databases and collaborative workspaces.',
    url: 'https://notion.so',
    build: 'Docs, wiki, knowledge base and lightweight project tracker',
  },
  {
    name: 'Figma',
    category: 'Design collaboration',
    description: 'A canvas-based interface with layers, properties, reusable components and collaboration tools.',
    url: 'https://figma.com',
    build: 'Design review board, component library and visual editor concepts',
  },
  {
    name: 'Vercel',
    category: 'Developer platform',
    description: 'Project-centric deployment workflows, build logs, domains and environment configuration.',
    url: 'https://vercel.com',
    build: 'Deployment dashboard, build history and environment settings',
  },
];

const sourceReferences = [
  {
    name: 'bolt.diy',
    owner: 'stackblitz-labs/bolt.diy',
    license: 'MIT',
    focus: 'Browser-based AI coding workspace and WebContainer workflow patterns.',
    url: 'https://github.com/stackblitz-labs/bolt.diy',
    action: 'Study the existing engine and workspace architecture; NOVARIS already descends from this codebase.',
  },
  {
    name: 'Dyad',
    owner: 'dyad-sh/dyad',
    license: 'License needs file-level review',
    focus: 'Local-first AI app builder, project iteration and model-provider integrations.',
    url: 'https://github.com/dyad-sh/dyad',
    action: 'Study project lifecycle and provider UX. Verify the root and subdirectory licenses before reuse.',
  },
  {
    name: 'Open Lovable',
    owner: 'firecrawl/open-lovable',
    license: 'MIT',
    focus: 'Website recreation workflow and chat-driven React generation.',
    url: 'https://github.com/firecrawl/open-lovable',
    action:
      'Study site-to-app analysis and generation flow; keep external crawling behind a safe, permission-aware feature.',
  },
  {
    name: 'Onlook',
    owner: 'onlook-dev/onlook',
    license: 'Apache-2.0',
    focus: 'Visual editing of real React code with AI-assisted design changes.',
    url: 'https://github.com/onlook-dev/onlook',
    action: 'Study visual selection, style editing and code synchronization.',
  },
  {
    name: 'OpenHands',
    owner: 'OpenHands/OpenHands',
    license: 'MIT',
    focus: 'Agent orchestration, task execution and tool-driven software development.',
    url: 'https://github.com/OpenHands/OpenHands',
    action: 'Study agent task states, tool execution visibility and recovery flows.',
  },
  {
    name: 'AI SDK',
    owner: 'vercel/ai',
    license: 'Check repository license and package terms',
    focus: 'Typed model calls, streaming UI, tool loops and provider adapters.',
    url: 'https://github.com/vercel/ai',
    action: 'Compare against NOVARIS current AI SDK usage before changing model orchestration.',
  },
  {
    name: 'shadcn/ui',
    owner: 'shadcn-ui/ui',
    license: 'MIT',
    focus: 'Accessible, composable interface primitives and design-system patterns.',
    url: 'https://github.com/shadcn-ui/ui',
    action: 'Borrow component patterns selectively; keep NOVARIS visual identity and accessibility.',
  },
  {
    name: 'Monaco Editor',
    owner: 'microsoft/monaco-editor',
    license: 'MIT',
    focus: 'Browser code editor, language services and editor interaction patterns.',
    url: 'https://github.com/microsoft/monaco-editor',
    action: 'Compare editor capabilities with the existing code editor before adding dependencies.',
  },
  {
    name: 'xterm.js',
    owner: 'xtermjs/xterm.js',
    license: 'MIT',
    focus: 'Terminal rendering and keyboard interaction in the browser.',
    url: 'https://github.com/xtermjs/xterm.js',
    action: 'Keep the existing terminal engine; use this upstream project for API and accessibility reference.',
  },
  {
    name: 'React Router',
    owner: 'remix-run/react-router',
    license: 'MIT',
    focus: 'Nested routes, data loading and view transitions.',
    url: 'https://github.com/remix-run/react-router',
    action: 'Use the router already installed in NOVARIS for consistent page transitions and route state.',
  },
];

const capabilityTracks = [
  ['AI models', 'Provider adapters, model discovery, streaming, tool calling and safe fallbacks.'],
  ['Build engine', 'Prompt-to-code generation, file operations, dependency setup and project recovery.'],
  ['Visual workspace', 'Code editor, preview, file explorer, terminal and responsive panel layouts.'],
  ['App examples', 'Realistic starter demos for SaaS, commerce, dashboards, portfolios and AI products.'],
  ['Project lifecycle', 'New project, saved chats, templates, version history, Git sync and export.'],
  ['Release workflow', 'Build checks, deployment targets, logs, environment settings and domain setup.'],
];

function researchPrompt(title: string, detail: string, source: string) {
  return [
    'NOVARIS_RESEARCH_TASK: Implement a research-backed improvement in my current NOVARIS project.',
    `Reference: ${title}`,
    `What to study: ${detail}`,
    `Source: ${source}`,
    'Inspect the current project first, research the supplied public source with available web tools, compare what already exists, verify license and security constraints, then implement the smallest useful NOVARIS-native improvement. Preserve working modules, avoid copying branding or proprietary assets, and run relevant checks. If source access or verification is unavailable, state that clearly and do not fabricate findings.',
  ].join('\n\n');
}

export default function Showcase() {
  return (
    <div className="novaris-app-shell">
      <Header />
      <main className="novaris-page novaris-showcase-page">
        <div className="novaris-page-heading">
          <div>
            <span className="novaris-eyebrow">WHAT YOU CAN BUILD</span>
            <h1>Ideas, meet real products.</h1>
            <p>
              Explore product patterns and open-source engineering references. Send a reference into the NOVARIS builder
              to research it or turn its ideas into an original NOVARIS feature.
            </p>
          </div>
          <Link to="/" viewTransition className="novaris-primary-button">
            <span className="i-ph:sparkle" /> Start building
          </Link>
        </div>

        <section className="novaris-section">
          <div className="novaris-section-heading">
            <div>
              <h2>Product inspiration</h2>
              <p>
                Real websites to study for workflows and interaction ideas. These are references, not NOVARIS-made
                demos.
              </p>
            </div>
            <span className="novaris-live-indicator">Reference library</span>
          </div>
          <div className="novaris-reference-grid">
            {productReferences.map((item) => (
              <article className="novaris-reference-card" key={item.name}>
                <div className="novaris-reference-top">
                  <span className="novaris-reference-mark">{item.name.slice(0, 1)}</span>
                  <span className="novaris-template-tag">{item.category}</span>
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="novaris-reference-build">
                  <strong>Build with NOVARIS</strong>
                  <span>{item.build}</span>
                </div>
                <div className="novaris-reference-actions">
                  <Link
                    to={`/?agent=1&prompt=${encodeURIComponent(researchPrompt(item.name, item.description + ' Build inspiration: ' + item.build, item.url))}`}
                    viewTransition
                    className="novaris-text-action"
                  >
                    Use this pattern in NOVARIS <span className="i-ph:arrow-right" />
                  </Link>
                  <a href={item.url} target="_blank" rel="noreferrer">
                    Visit reference <span className="i-ph:arrow-up-right" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="novaris-section">
          <div className="novaris-section-heading">
            <div>
              <h2>Open-source engineering library</h2>
              <p>
                Choose a repository to send its URL and engineering focus into the builder. NOVARIS will be asked to
                inspect compatibility, licensing and security before proposing any reuse.
              </p>
            </div>
            <span className="novaris-live-indicator">GitHub references</span>
          </div>
          <div className="novaris-repo-list">
            {sourceReferences.map((repo) => (
              <article className="novaris-repo-card" key={repo.owner}>
                <div className="novaris-repo-heading">
                  <div>
                    <h3>{repo.name}</h3>
                    <span>{repo.owner}</span>
                  </div>
                  <span className="novaris-template-tag">{repo.license}</span>
                </div>
                <p>{repo.focus}</p>
                <div className="novaris-repo-action">
                  <strong>How it can help</strong>
                  <span>{repo.action}</span>
                </div>
                <div className="novaris-reference-actions">
                  <Link
                    to={`/?agent=1&prompt=${encodeURIComponent(researchPrompt(repo.name, repo.focus + ' ' + repo.action, repo.url))}`}
                    viewTransition
                    className="novaris-text-action"
                  >
                    Research with NOVARIS <span className="i-ph:arrow-right" />
                  </Link>
                  <a href={repo.url} target="_blank" rel="noreferrer">
                    Open GitHub repository <span className="i-ph:arrow-up-right" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="novaris-section">
          <div className="novaris-section-heading">
            <div>
              <h2>What NOVARIS is working toward</h2>
              <p>These are capability tracks, not claims that every feature is already available.</p>
            </div>
          </div>
          <div className="novaris-capability-grid">
            {capabilityTracks.map(([title, description], index) => (
              <article className="novaris-capability-card" key={title}>
                <span>0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <p className="novaris-footnote">
          All trademarks belong to their respective owners. NOVARIS uses these products as independent design and
          engineering references, not as endorsements or claims of affiliation.
        </p>
      </main>
    </div>
  );
}
