# Architecture & Engineering Decisions

## 1. Stack & Runtime

| Decision             | Choice                                                                  | Rationale                                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full-stack runtime   | SvelteKit + Hono on Cloudflare Workers (`@sveltejs/adapter-cloudflare`) | Single deployable edge Worker serving SSR/SPA UI, REST API (`/api/*`), and scheduled cron (`scheduled()`).                                                               |
| Database & ORM       | Cloudflare D1 (SQLite) + Drizzle ORM                                    | Typed SQL schema with versioned migrations in `migrations/` and local Miniflare execution for zero-network integration tests.                                            |
| Validation           | Zod (server) + inline field validation (client)                         | Server is the single authority; client mirrors rules for immediate accessible feedback (`role="alert"`, `aria-describedby`).                                             |
| AI script generation | OpenRouter HTTP API (`OPENROUTER_MODEL` + `OPENROUTER_FALLBACK_MODEL`)  | Configurable model via environment variable, automatic fallback to secondary model, explicit error if both fail. Prompt versioned in `src/lib/shared/prompt-version.ts`. |
| Publishing           | Telegram Bot API + Markdown/CSV export                                  | Direct channel connection, connection test, live message preview (editable hashtags, footer, link card), immediate send, cron scheduling, and retry history.             |
| Email                | Direct SMTP over TCP (`cloudflare:sockets` in Workers / Node socket)    | Real password recovery links (single-use, hashed in D1) and billing receipt copies without third-party lock-in. Fails visibly when SMTP is not configured.               |
| Billing              | Mercado Pago Checkout + HMAC-SHA256 webhook                             | Supports full payment, 2–12x installments, and split payment (half now, remaining balance within 30 days) with sequential receipts and idempotent webhook handling.      |

## 2. Reference Alignment

Issue #6 names `n8n-io/n8n` as the structural reference for workflow automation repositories.

| Reference    | Principle mirrored                                                         | Where in Letrimo                                                                                                            | Divergence                                                                                                                                                                     |
| ------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `n8n-io/n8n` | Pipeline as first-class deterministic artifact tested with RSS fixtures    | `src/lib/server/services/feeds/`, `src/lib/shared/prompt-version.ts`, `test/unit/feeds.test.ts`, `test/unit/script.test.ts` | Delivered as a full multi-tenant web application (SvelteKit + Hono + D1) rather than a standalone n8n JSON canvas export, covering human review, auth, and billing end to end. |
| `n8n-io/n8n` | CI quality gates separating static checks, unit/integration tests, and E2E | `.github/workflows/ci.yml` (`check-and-unit` + `e2e`)                                                                       | Uses npm workspaces-free single package on Cloudflare Workers instead of pnpm monorepo.                                                                                        |

## 3. Security & Multi-Tenancy

- **Owner isolation**: Every table (`sources`, `articles`, `scripts`, `channels`, `deliveries`, `charges`, `receipts`) is keyed by `workspaceId` extracted from the authenticated session cookie. Cross-account access returns 404/403 and is covered by integration and E2E tests.
- **SSRF protection**: RSS URLs are checked against private/loopback ranges and non-HTTP(S) schemes before fetching (`FEED_ALLOW_PRIVATE=1` is opt-in for local test stubs only).
- **Rate limiting**: D1-backed fixed-window limits protect `/api/auth/entrar`, `/api/auth/registrar`, `/api/auth/recuperar`, and `/api/noticias/:id/roteiro`.
- **Origin check**: State-changing `/api/*` endpoints verify the `Origin` header matches `APP_URL`.

## 4. Clean Code Audit (`medir_codigo.py`)

Measured against production code in `src/`:

| Metric                             | Target | Measured (`src/`) |
| ---------------------------------- | ------ | ----------------- |
| Production files                   | —      | 54                |
| Files > 300 lines                  | 0      | 0                 |
| Files > 500 lines                  | 0      | 0                 |
| Type escapes (`any`, `@ts-ignore`) | 0      | 0                 |
| Debug logs (`console.log`)         | 0      | 0                 |
| `TODO` / `FIXME`                   | 0      | 0                 |

Stylesheets in `src/lib/styles/` are split by domain (`letrimo.css`, `landing.css`, `auth.css`, `pauta.css`, `cabine.css`, `prompter.css`, `saida.css`, `planos.css`, `recibo.css`) using a single token palette and two self-hosted variable fonts (Source Serif 4 for reading surfaces, Schibsted Grotesk for interface) and Feather Icons.
