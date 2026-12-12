import { and, count, eq, inArray } from 'drizzle-orm';
import type { SourceInput } from '../../shared/validators';
import type { AppDb } from '../db/client';
import { articles, sources } from '../db/schema';
import type { Deps } from '../deps';
import type { Env } from '../env';
import { newId } from '../lib/crypto';
import { MINUTE } from '../lib/time';
import { FeedFetchError, fetchFeedXml } from './feeds/fetch';
import { parseFeed } from './feeds/parse';

export interface SourceDto {
  id: string;
  nome: string;
  url: string;
  cadaMinutos: number;
  ativa: boolean;
  ultimaColeta: number | null;
  ok: boolean | null;
  erro: string | null;
  itens: number;
}

type SourceRow = typeof sources.$inferSelect;

export async function listSources(db: AppDb, workspaceId: string): Promise<SourceDto[]> {
  const rows = await db
    .select()
    .from(sources)
    .where(eq(sources.workspaceId, workspaceId))
    .orderBy(sources.createdAt);
  const counts = await db
    .select({ sourceId: articles.sourceId, n: count() })
    .from(articles)
    .where(eq(articles.workspaceId, workspaceId))
    .groupBy(articles.sourceId);
  const byId = new Map(counts.map((c) => [c.sourceId, c.n]));
  return rows.map((row) => toDto(row, byId.get(row.id) ?? 0));
}

export const toDto = (row: SourceRow, itens: number): SourceDto => ({
  id: row.id,
  nome: row.name,
  url: row.url,
  cadaMinutos: row.everyMinutes,
  ativa: row.active,
  ultimaColeta: row.lastFetchAt,
  ok: row.lastOk,
  erro: row.lastError,
  itens,
});

export const countSources = async (db: AppDb, workspaceId: string): Promise<number> =>
  (await db.select({ n: count() }).from(sources).where(eq(sources.workspaceId, workspaceId)).get())
    ?.n ?? 0;

export async function createSource(
  db: AppDb,
  workspaceId: string,
  input: SourceInput,
  now: number,
): Promise<SourceRow | 'duplicada'> {
  const duplicated = await db
    .select({ id: sources.id })
    .from(sources)
    .where(and(eq(sources.workspaceId, workspaceId), eq(sources.url, input.url)))
    .get();
  if (duplicated) return 'duplicada';
  const row = {
    id: newId(),
    workspaceId,
    name: input.nome,
    url: input.url,
    everyMinutes: input.cadaMinutos,
    active: true,
    lastFetchAt: null,
    lastOk: null,
    lastError: null,
    createdAt: now,
  };
  await db.insert(sources).values(row);
  return row;
}

export async function findSource(
  db: AppDb,
  workspaceId: string,
  id: string,
): Promise<SourceRow | undefined> {
  return db
    .select()
    .from(sources)
    .where(and(eq(sources.id, id), eq(sources.workspaceId, workspaceId)))
    .get();
}

/** Coleta uma fonte: baixa o feed, grava as notícias novas e registra o resultado. */
export async function collectSource(
  db: AppDb,
  env: Env,
  deps: Deps,
  source: SourceRow,
): Promise<{ novas: number; erro?: string }> {
  const now = deps.now();
  try {
    const xml = await fetchFeedXml(deps.fetch, source.url, env.FEED_ALLOW_PRIVATE === '1');
    const items = parseFeed(xml);
    const known = items.length
      ? await db
          .select({ guid: articles.guid })
          .from(articles)
          .where(
            and(
              eq(articles.sourceId, source.id),
              inArray(
                articles.guid,
                items.map((i) => i.guid),
              ),
            ),
          )
          .all()
      : [];
    const seen = new Set(known.map((k) => k.guid));
    const fresh = items.filter((item) => !seen.has(item.guid));
    for (const item of fresh) {
      await db.insert(articles).values({
        id: newId(),
        workspaceId: source.workspaceId,
        sourceId: source.id,
        sourceName: source.name,
        guid: item.guid,
        title: item.title,
        link: item.link,
        body: item.body,
        publishedAt: item.publishedAt || now,
        createdAt: now,
      });
    }
    await db
      .update(sources)
      .set({ lastFetchAt: now, lastOk: true, lastError: null })
      .where(eq(sources.id, source.id));
    return { novas: fresh.length };
  } catch (error) {
    const message =
      error instanceof FeedFetchError || error instanceof Error
        ? error.message
        : 'Falha desconhecida.';
    await db
      .update(sources)
      .set({ lastFetchAt: now, lastOk: false, lastError: message })
      .where(eq(sources.id, source.id));
    return { novas: 0, erro: message };
  }
}

/** Fontes ativas cuja próxima coleta já venceu (usado pelo cron). */
export async function dueSources(db: AppDb, now: number): Promise<SourceRow[]> {
  const rows = await db.select().from(sources).where(eq(sources.active, true));
  return rows.filter(
    (row) => row.lastFetchAt === null || now - row.lastFetchAt >= row.everyMinutes * MINUTE,
  );
}
