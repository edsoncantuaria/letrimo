# Contributing to Letrimo

Thank you for your interest in contributing to Letrimo.

## Local Setup

Requirements:

- Node.js 22+
- npm 10+

```bash
git clone <repo-url>
cd letrimo
npm ci
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev
```

## Quality Gates

Every pull request must pass all local and CI checks:

```bash
npm run check      # svelte-check + eslint + prettier --check
npm run test       # Vitest unit & integration tests (Miniflare D1, zero external network)
npm run test:e2e   # Playwright E2E flows & responsive/a11y checks (390, 768, 1366, 1440)
npm run build      # SvelteKit Cloudflare adapter production build
```

## Code Standards

- **Strict TypeScript**: zero `any`, zero `@ts-ignore`, zero `console.log` in `src/`.
- **Small, focused modules**: keep production files under 300 lines (hard cap 500) and UI components under 200 lines. Business rules live in pure services under `src/lib/server/services/` and `src/lib/shared/`, never inside route handlers or Svelte templates.
- **Server + client validation**: validate inputs with Zod on the server (authoritative) and provide inline accessible error feedback on the client.
- **No external network in tests**: all providers (RSS, OpenRouter, Telegram, Mercado Pago, SMTP) use local stubs in unit, integration, and E2E tests.
- **Conventional Commits**: use clear, concise commit messages describing what changed and why.

## Pull Requests

1. Create a feature branch from `main`.
2. Add or update unit, integration, and E2E tests for your changes.
3. Run `npm run check`, `npm run test`, and `npm run test:e2e`.
4. Open a pull request describing the motivation, behavior, and test evidence.
