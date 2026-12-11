import type { Deps } from './deps';

export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  APP_URL: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  OPENROUTER_FALLBACK_MODEL?: string;
  OPENROUTER_API_BASE?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_API_BASE?: string;
  PAYMENT_PROVIDER?: string;
  MERCADOPAGO_ACCESS_TOKEN?: string;
  MERCADOPAGO_WEBHOOK_SECRET?: string;
  MERCADOPAGO_API_BASE?: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_SECURE?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  SMTP_FROM?: string;
  /** Aceita feeds em hosts internos (rede privada, desenvolvimento). */
  FEED_ALLOW_PRIVATE?: string;
}

export interface SessionUser {
  userId: string;
  workspaceId: string;
  name: string;
  email: string;
}

export type AppBindings = { Bindings: Env; Variables: { user: SessionUser; deps: Deps } };
