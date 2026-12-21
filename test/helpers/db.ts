import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { getDb, type AppDb } from '../../src/lib/server/db/client';
import type { Env } from '../../src/lib/server/env';

export interface TestDb {
  db: AppDb;
  d1: D1Database;
  env: Env;
  close: () => Promise<void>;
}

const DIR = new URL('../../migrations/', import.meta.url);
const MIGRATION = readdirSync(DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(new URL(f, DIR), 'utf8'))
  .join('\n--> statement-breakpoint\n');

export const TEST_ENV: Omit<Env, 'DB'> = {
  APP_URL: 'http://letrimo.test',
  OPENROUTER_API_KEY: 'chave-de-teste',
  OPENROUTER_MODEL: 'modelo/principal',
  OPENROUTER_FALLBACK_MODEL: 'modelo/reserva',
  OPENROUTER_API_BASE: 'http://ia.test/v1',
  TELEGRAM_BOT_TOKEN: 'bot-de-teste',
  TELEGRAM_API_BASE: 'http://telegram.test',
  MERCADOPAGO_ACCESS_TOKEN: 'mp-de-teste',
  MERCADOPAGO_WEBHOOK_SECRET: 'segredo-do-webhook',
  MERCADOPAGO_API_BASE: 'http://mp.test',
};

/** D1 local em memória (Miniflare) com as migrations reais aplicadas. */
export async function createTestDb(overrides: Partial<Env> = {}): Promise<TestDb> {
  const mf = new Miniflare({
    modules: true,
    script: 'export default { fetch() { return new Response("ok"); } }',
    d1Databases: { DB: crypto.randomUUID() },
  });
  const d1 = (await mf.getD1Database('DB')) as unknown as D1Database;
  for (const statement of MIGRATION.split('--> statement-breakpoint')) {
    if (statement.trim()) await d1.prepare(statement).run();
  }
  const env: Env = { DB: d1, ...TEST_ENV, ...overrides };
  return { db: getDb(d1), d1, env, close: () => mf.dispose() };
}
