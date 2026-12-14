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

## Cloudflare Worker + D1 setup

This repository is configured for a Cloudflare Worker deployment through the existing Cloudflare Vite plugin and Wrangler entry point. Do **not** deploy it as a plain static Pages site with `build/client`: the app uses server-side React Router routes.

1. Install dependencies with Node.js 22.12+ and pnpm 9.15.9+.
2. Authenticate Wrangler with `pnpm exec wrangler login` (or provide Cloudflare credentials through your CI secret store).
3. Create the D1 database once: `pnpm run d1:create`. Cloudflare prints a database ID.
4. Add the returned ID to the root `wrangler.jsonc` under a `d1_databases` array:
   
   ```jsonc
   "d1_databases": [
     {
       "binding": "NOVARIS_DB",
       "database_name": "novaris-db",
       "database_id": "PASTE_THE_REAL_DATABASE_ID_HERE"
     }
   ],
   ```

   Place this property at the top level beside `migrations_dir`. Do not leave the example text as the database ID.
5. Apply the schema remotely: `pnpm run d1:migrate:remote`. For local development, use `pnpm run d1:migrate:local`.
6. Deploy the Worker: `pnpm run deploy`.
7. Verify the database binding at `/api/novaris/db-status`; it should return `configured: true` and `ready: true`.

The migration in `migrations/0001_novaris_core.sql` creates the project, deployment, and deployment-event tables. The D1 database ID is intentionally not committed because it is specific to your Cloudflare account.

### Runtime secrets

Set provider keys as Worker secrets only when you intend to use those providers, for example:

```bash
pnpm exec wrangler secret put GOOGLE_GENERATIVE_AI_API_KEY
pnpm exec wrangler secret put GROQ_API_KEY
```

Never commit API tokens, provider keys, or `.env.local`. Cloudflare account/deploy credentials belong in your deployment environment or CI secret store, not in client-visible variables.
