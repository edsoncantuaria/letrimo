import { eq } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { rateLimits } from '../db/schema';

export interface Limit {
  /** Número máximo de ocorrências por janela. */
  max: number;
  windowMs: number;
}

/** Conta uma ocorrência na janela fixa da chave. `true` quando ainda está dentro do limite. */
export async function hit(db: AppDb, key: string, limit: Limit, now: number): Promise<boolean> {
  const row = await db.select().from(rateLimits).where(eq(rateLimits.key, key)).get();
  if (!row || now - row.windowStart >= limit.windowMs) {
    await db
      .insert(rateLimits)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, windowStart: now } });
    return true;
  }
  if (row.count >= limit.max) return false;
  await db
    .update(rateLimits)
    .set({ count: row.count + 1 })
    .where(eq(rateLimits.key, key));
  return true;
}

export async function reset(db: AppDb, key: string): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
