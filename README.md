<a id="readme-top"></a>

<div align="center">
  <img src="static/favicon.svg" alt="Letrimo logo" width="88" height="88" />
  <h1>Letrimo</h1>
  <p><strong>Reads chosen RSS feeds, drafts 30-second scripts citing the source, routes to human review, and publishes to Telegram.</strong></p>
  <p>Built for independent creators, small newsrooms, and content agencies running on Cloudflare Workers + D1.</p>
  <p>
    <a href="#quickstart">Quickstart</a> ·
    <a href="#what-it-is">What it is</a> ·
    <a href="#what-it-validates">What it validates</a> ·
    <a href="#how-to-test">How to test</a> ·
    <a href="#configuration--deploy">Deploy</a> ·
    <a href="LICENSE">License</a>
  </p>
  <p><strong><a href="README.md">English</a></strong> · <a href="README.pt-BR.md">Português</a> · <a href="README.es.md">Español</a></p>
</div>

![Landing page with the interactive 30-second teleprompter booth](docs/assets/landing-1440.png)

![Letrimo](docs/assets/cabine-1440.png)

> [!IMPORTANT]
> Letrimo generates draft scripts from RSS items explicitly added by the account. Every draft flags missing facts (`[[ ]]`) and requires human review before publishing. External providers (OpenRouter, Telegram Bot API, Mercado Pago, SMTP) are configured via environment variables; automated tests run locally against deterministic stubs with zero external network calls.

## What it is

Letrimo turns curated RSS/Atom feeds into ready-to-read 30-second video scripts and Telegram channel posts:

1. **Pauta (RSS Sources)**: register RSS/Atom feeds, test connectivity, pause/resume sources, configure collection cadence, and collect stories on demand.
2. **Cabine (Teleprompter & Human Review)**: generate a 5-sentence 30-second script via OpenRouter (with automatic fallback model), read it in a real-time teleprompter with a 30 s clock, a segmented ruler (one block per sentence, proportional to its reading time), interactive scrubber, speed selector (`0.75×`–`1.5×`), and cross-highlighted original feed text. Missing facts are highlighted as clickable gaps (`[[ ]]`) whose brackets open when the sentence reaches the read line, and approving a script with open gaps asks for explicit confirmation.
3. **Saída (Telegram & Export)**: connect and test a Telegram channel, inspect a live Telegram message preview (toggle or edit hashtags, source footer, and link preview card), send immediately, schedule/reschedule/cancel cron delivery, retry failed deliveries, or export approved/all scripts as Markdown or CSV.
4. **Plans & Billing**: upgrade plans with full payment, 2–12× installments, or split payment (half now, remaining balance within 30 days) via Mercado Pago checkout, signed webhook verification, sequential receipts, and SMTP email copies.

## What it is not

- Not an automatic scraper or content thief: Letrimo only reads public RSS/Atom feeds the account adds and always cites the original source.
- Not a hands-free auto-publisher: scripts pass through human review (`rascunho` → `revisao` → `aprovado`) before reaching the output queue.
- Not a video renderer: Letrimo delivers the timed 30-second teleprompter script, Telegram post, and structured export.

## Quickstart

Requirements: **Node.js 22+** and **npm 10+**.

```bash
git clone <repo-url>
cd letrimo
npm ci
cp .env.example .dev.vars
npm run db:migrate:local
npm run build
npm run preview
```

Open `http://127.0.0.1:8788` and create an account at `/criar-conta`.

Optional local demo dataset (never enabled by default):

```bash
npm run seed:demo
```

## Features

| Area                  | What you can verify                                                                                                                                                                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication        | Registration, login, logout, session cookies (`HttpOnly`, `SameSite=Lax`), account deletion (workspace data removed), and single-use SMTP password recovery                                                                                                           |
| Pauta (RSS)           | Add/edit/pause/delete feeds, SSRF guard blocking private hosts, on-demand collection, per-source error tracking                                                                                                                                                       |
| Cabine (Teleprompter) | OpenRouter generation with primary + fallback model, 30 s clock, segmented per-sentence ruler, interactive scrubber, speed control, cross-highlighted source text, clickable gap alerts, inline sentence editor (filling a gap clears it), discard confirmation modal |
| Saída (Telegram)      | Channel connection & test, live Telegram preview, editable hashtags/footer/link card, send now, schedule + reschedule + cancel schedule + cron delivery, retry failed sends, Markdown/CSV export                                                                      |
| Billing & Receipts    | Mercado Pago checkout, 2–12× installments, split payment (half now + 30-day balance), HMAC-SHA256 webhook verification, sequential receipts (`YYYY-NNNNNN`), email copy                                                                                               |
| Responsive & A11y     | Verified at `390px`, `768px`, `1366px`, and `1440px` with zero horizontal overflow, ≥ 44 px touch targets, `prefers-reduced-motion` support, and zero WCAG 2.0 AA axe violations                                                                                      |
| Languages             | English (default), Brazilian Portuguese and Spanish interface with a selector (exports and the receipt e-mail follow it); scripts and Telegram messages are written in Portuguese                                                                                     |

## What it validates

| Rule                         | Server & Client Behavior                                                                                                        | Test Coverage                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Account registration & login | Name length, valid email, password ≥ 10 chars, terms acceptance, unique email                                                   | [auth.test.ts](test/integration/auth.test.ts), [auth.spec.ts](e2e/auth.spec.ts)                                         |
| Account deletion             | `DELETE /conta` removes user, sessions, sources, stories, scripts, deliveries, and billing rows; email becomes reusable         | [auth.test.ts](test/integration/auth.test.ts), [jornada.spec.ts](e2e/jornada.spec.ts)                                   |
| Rate limiting                | 5 failed logins per window blocked; registration, password reset, and script generation throttled in D1                         | [auth.test.ts](test/integration/auth.test.ts)                                                                           |
| Password recovery            | Single-use hashed token with expiry sent via SMTP; fails visibly if SMTP is unconfigured; token invalidated after use           | [auth.test.ts](test/integration/auth.test.ts), [smtp.test.ts](test/unit/smtp.test.ts), [auth.spec.ts](e2e/auth.spec.ts) |
| RSS URL & SSRF               | HTTP(S) only; blocks loopback, link-local, and private network ranges in production; parses RSS 2.0 & Atom                      | [feeds.test.ts](test/unit/feeds.test.ts)                                                                                |
| Script structure & timing    | 5 sentences, 30 s word-rate ceiling check, `[[ ]]` gap detection, primary → fallback AI model                                   | [script.test.ts](test/unit/script.test.ts), [flow.test.ts](test/integration/flow.test.ts)                               |
| Multi-tenant isolation       | All queries scoped by `workspaceId`; cross-account reads, edits, approvals, sends, and exports rejected                         | [flow.test.ts](test/integration/flow.test.ts), [flow.spec.ts](e2e/flow.spec.ts), [jornada.spec.ts](e2e/jornada.spec.ts) |
| Telegram formatting & cron   | Channel `@handle` validation, message escaping, scheduled/rescheduled/cancelled cron single-delivery idempotency, failure retry | [telegram.test.ts](test/unit/telegram.test.ts), [flow.test.ts](test/integration/flow.test.ts)                           |
| Billing & webhooks           | Plan validation, 2–12× installments, half-now balance tracking, HMAC-SHA256 webhook signature, idempotent approval              | [billing.test.ts](test/integration/billing.test.ts), [flow.spec.ts](e2e/flow.spec.ts)                                   |
| Accessibility & viewports    | Zero console errors, zero external requests, zero overflow, ≥ 44 px touch targets, WCAG AA, `prefers-reduced-motion`            | [responsive.spec.ts](e2e/responsive.spec.ts)                                                                            |

## How to test

The same commands run in [CI](.github/workflows/ci.yml) on a clean clone with zero secrets and zero external network access:

```bash
npm run check        # svelte-check + eslint + prettier --check
npm run test         # 80 Vitest unit & integration tests (Miniflare D1)
npm run test:e2e     # 18 Playwright E2E (flows, journey, responsive 390/768/1366/1440 & WCAG AA)
npm run screenshots  # Deterministic screenshots in capturas/<screen>-<width>.png
npm run build        # Production Cloudflare Worker bundle
```

## Configuration & Deploy

Before deploying any update, apply pending D1 migrations, including `migrations/0001_order_locale.sql`, which adds `orders.locale` to store the language chosen at checkout.

1. Copy `.env.example` to `.dev.vars` for local development, or set production secrets with `wrangler secret put`:
   - `APP_URL` — public origin (used for Origin/CSRF checks, password reset links, and payment callbacks)
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODEL`
   - `TELEGRAM_BOT_TOKEN`
   - `PAYMENT_PROVIDER=mercadopago`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (`starttls` | `tls` | `none`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - Optional (internal network and automated tests): `FEED_ALLOW_PRIVATE`, `OPENROUTER_API_BASE`, `TELEGRAM_API_BASE`, `MERCADOPAGO_API_BASE`
2. Create the D1 database in Cloudflare and update `database_id` in `wrangler.toml`:
   ```bash
   npx wrangler d1 create cue-db
   npx wrangler d1 migrations apply cue-db --remote
   ```
   > **Note:** The D1 database name remains `cue-db` (legacy identifier from a previous brand) to avoid a destructive migration on existing installs. The worker name is now `letrimo` (see `wrangler.toml`). Migration path: create a new database with `wrangler d1 create letrimo-db`, copy rows, and swap the binding.
3. Build and deploy:
   ```bash
   npm run build
   npx wrangler deploy
   ```

## Project Structure

```text
src/
  lib/
    shared/          # Pure validators, script timing/gap logic, plans, versioned prompt
    server/
      ai/            # OpenRouter client + prompt builder
      auth/          # Session middleware + auth service (incl. account deletion)
      db/            # Drizzle schema + D1 client
      http/          # Body parser, rate limit, response helpers
      providers/     # Telegram, Mercado Pago, SMTP mailer
      routes/        # Hono API routes (auth, sources, stories, output, billing, account)
      services/      # Domain services (feeds, stories, publishing, billing, export)
    components/      # Svelte 5 UI components (Prompter, TimeRuler, StoryQueue, TelegramPreview, …)
    styles/          # Modular CSS tokens and screen stylesheets (Source Serif 4 + Schibsted Grotesk, self-hosted)
  routes/            # SvelteKit public pages and authenticated (app) routes
migrations/          # Versioned D1 SQL migrations
test/                # Vitest unit & Miniflare integration tests
e2e/                 # Playwright E2E specs + local provider stub server
scripts/             # E2E prep, deterministic screenshot generator, optional demo seed
docs/                # Architecture, engineering decisions & visual differentiation
```

See [docs/decisions.md](docs/decisions.md) for architecture choices and [docs/diferenciacao.md](docs/diferenciacao.md) for the visual identity record.

## Contributing & Security

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- Report security issues privately following [SECURITY.md](SECURITY.md).
- Participation is governed by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) — Edson Cantuaria A. Neto · [edsondev.com.br](https://edsondev.com.br)
