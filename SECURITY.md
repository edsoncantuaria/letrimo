# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Letrimo, please report it privately by emailing `edsoncantuaria@outlook.com` instead of opening a public issue.

Include:

- A clear description of the vulnerability and its impact.
- Steps to reproduce or a proof of concept.
- Any suggested mitigation if known.

You will receive an acknowledgment within 48 hours and updates as the issue is investigated and patched.

## Threat Model & Controls

Letrimo implements the following security controls in production:

- **Authentication & Sessions**: PBKDF2-SHA256 password hashing with per-user random salt, opaque session tokens stored as SHA-256 hashes in D1, `HttpOnly`, `SameSite=Lax`, and `Secure` (in HTTPS) cookies.
- **Password Recovery**: single-use, time-limited reset tokens delivered exclusively via SMTP (never returned in HTTP responses or logs).
- **Multi-Tenant Authorization**: every source, article, script, channel, delivery, and billing record is scoped by `workspaceId` derived from the authenticated session, preventing IDOR across accounts.
- **SSRF Protection**: RSS feed URLs are validated to block private/loopback IP ranges and non-HTTP(S) schemes in production (`FEED_ALLOW_PRIVATE` is disabled by default).
- **CSRF & Origin Checks**: state-changing API requests validate the `Origin` header against `APP_URL`.
- **Rate Limiting**: fixed-window rate limits backed by D1 protect login, registration, password reset, and AI script generation routes.
- **Webhook Verification**: Mercado Pago webhooks verify HMAC-SHA256 signatures using `MERCADOPAGO_WEBHOOK_SECRET` and process events idempotently.
- **Secrets Management**: no secrets are committed to the repository; production credentials are configured via `wrangler secret put`.
