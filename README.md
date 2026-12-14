# Novaris Deploy

**Novaris App Engine** — an AI-powered software development workspace built on the open-source Bolt.diy foundation.

Novaris Deploy brings natural-language app creation, a multi-file code workspace, WebContainer-powered live preview, and a provider-flexible AI layer into one development environment. The platform is being evolved toward a Cloudflare-first deployment control plane.

## Current foundation

- React + React Router + Vite application architecture.
- WebContainers for in-browser project development and preview.
- AI SDK provider integrations, including Google Gemini and Groq.
- Existing Git workflows, ZIP export, MCP integrations, and deployment integrations.
- Cloudflare Vite plugin and Wrangler tooling already included in the project.

## Requirements

- Node.js >= 22.12.0
- pnpm >= 9.15.9

## Local development

```bash
pnpm install
cp .env.example .env.local
pnpm run dev
```

Open http://localhost:5173.

Add your own provider credentials to the ignored `.env.local` file. Gemini uses `GOOGLE_GENERATIVE_AI_API_KEY`; Groq uses `GROQ_API_KEY`. You only need to configure the providers you intend to use.

For Cloudflare deployment work, configure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in your local environment. Keep credentials server-side: do not add the `VITE_` prefix to secret values and never commit `.env.local`.

## Useful commands

| Command | Purpose |
|---|---|
| `pnpm run dev` | Start the development server |
| `pnpm run build` | Create the production build |
| `pnpm run typecheck` | Run TypeScript checks |
| `pnpm run lint` | Run ESLint |
| `pnpm test` | Run the test suite |
| `pnpm run deploy` | Build and deploy with Wrangler |

## Architecture direction

The existing Builder and WebContainer workflow remains the core workspace. The planned Novaris control plane will add Dashboard, Deployments, Templates, and Settings views without replacing that working builder. Cloudflare Workers and D1 are the preferred platform services; browser storage remains the fallback when a D1 binding is not configured.

## Upstream foundation and licensing

Novaris Deploy is derived from [bolt.diy](https://github.com/stackblitz-labs/bolt.diy). See [LICENSE](LICENSE) and the upstream project's licensing and third-party service terms before distributing or operating the platform.
