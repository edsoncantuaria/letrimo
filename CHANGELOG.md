# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-12

### Changed

- **Rebrand**: Cue → Vozin across UI, landing, metadata/OG, manifest, logo/favicon, emails, READMEs (EN/PT), docs, package.json, wrangler configs, cookie/session name (`vozin_session`), internal identifiers, and export filenames (`roteiros-vozin.*`).
- **Semantic status trio** (icon + label, never color-only): publicado = turquesa #35D6C2; aguardando revisão = âmbar-estúdio #E0A93B; fonte fora/falha = coral #FF6B5E. Contrast AA verified on graphite #15171A.
- **Cookie renamed** to `vozin_session` — invalidates existing sessions on deploy.
- **Database note**: D1 database name remains `cue-db` to avoid destructive migration on existing installs. Worker name is now `vozin` (see `wrangler.toml`).

## [1.0.0] - 2026-12-11

### Added

- **Authentication & Accounts**: registration, login, session management, account deletion, and single-use SMTP password recovery.
- **Pauta (RSS Sources)**: add, test, pause/resume, collect on demand, and remove RSS/Atom feeds with SSRF protection and per-workspace isolation.
- **Cabine (Teleprompter & Review)**: AI-generated 30-second scripts via OpenRouter with primary/fallback model support, explicit source citations and `[[ ]]` gap markers, interactive teleprompter with live 30 s clock, scrubber, speed selector (`0.75x`–`1.5x`), cross-highlighted original feed text, inline sentence editor, and human review workflow (draft → review → approved).
- **Saída (Telegram & Export)**: Telegram Bot API channel connection and test, live Telegram message preview with configurable hashtags, footer, and link card, immediate send, scheduled publishing with cron delivery, history with retry, and Markdown/CSV export.
- **Billing & Receipts**: plan upgrades with full payment, 2–12x installments, or split payment (half now, balance within 30 days) via Mercado Pago checkout, signed webhook processing, sequential receipts, and email receipt copies.
- **Testing & CI**: 70 Vitest unit/integration tests, Playwright E2E and responsive/WCAG AA accessibility suite across 390, 768, 1366, and 1440 px viewports, deterministic screenshot script, and GitHub Actions CI workflow.
