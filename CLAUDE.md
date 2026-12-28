# CLAUDE.md

Guidance for Claude Code (and the Sentry triage bot) working in this repo.

Sayso's web app: React 19 + Vite + TypeScript, deployed on Vercel. It talks to the Node/Express API in `sayso-backend`.

## Commands

```bash
npm run dev      # Vite dev server on :5173
npm run build    # tsc -b && vite build
npm run lint     # eslint
npm test         # vitest run (npm run test:watch to watch)
```

## Branches

PRs target `development`. `staging` and `main` only receive promotions. Every PR runs the `Validate` check (`.github/workflows/ci.yml`: lint, `tsc -b`, `npm test`), and it is required, next to Vercel's build.

## Environment

Vercel builds `main` as production and `staging` as staging; PR previews use the Preview environment. Each environment needs its own `VITE_*` variables (Vite inlines them at build time).

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) of the same Supabase project: `sayso-app` for production, `sayso-staging` for staging, Preview and local `.env`. Never the `sb_secret_…` key.
- `VITE_SUPABASE_ANON_KEY` is retired (SAYSO-817), with no fallback. `vite build` fails when the publishable key is missing, is not `sb_publishable_…` or is a legacy `eyJ…` JWT, and when the bundle carries a legacy Supabase key (`build/supabaseKeyGuard.ts`). A leftover `VITE_SUPABASE_ANON_KEY` only warns; remove it.

## Testing

Vitest with jsdom and Testing Library (`vitest.config.ts`, separate from `vite.config.ts` so tests never load the Sentry plugin). Tests live next to the code they cover as `*.test.ts` / `*.test.tsx` (`src/`, and `build/` for build-time plugins).

Coverage is thin and deliberate. Write:

- **Unit tests** for pure logic: utils, formatters, the Sentry filters (`src/config/sentry.ts`).
- **Component tests** for UI bugs: render the component, act on it the way the user did, assert it doesn't break. A bug fix comes with a test that fails without the fix.

Don't chase coverage, and don't add end-to-end browser tests.

## Rules

- Never use plain `React.lazy` / `lazy()`: use `lazyView` from `@/utils/lazyView` (ESLint enforces it). Plain `lazy()` crashes on stale-chunk reloads after a deploy (SAYSO-APP-CZ).
