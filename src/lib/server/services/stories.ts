import { and, desc, eq } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { articles, scripts, sources } from '../db/schema';

export type StoryStatus = 'novo' | 'rascunho' | 'revisao' | 'aprovado' | 'publicado' | 'falha';

export interface ScriptDto {
  id: string;
  resumo: string;
  frases: string[];
  hashtags: string[];
  lacunas: string[];
  modelo: string;
  versaoPrompt: string;
}

export interface StoryDto {
  id: string;
  titulo: string;
  fonteId: string;
  fonteNome: string;
  link: string;
  hora: number;
  status: StoryStatus;
  roteiro: ScriptDto | null;
  original?: string;
}

type ScriptRow = typeof scripts.$inferSelect;

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean);

export const toScriptDto = (row: ScriptRow): ScriptDto => ({
  id: row.id,
  resumo: row.summary,
  frases: JSON.parse(row.sentences) as string[],
  hashtags: words(row.hashtags),
  lacunas: JSON.parse(row.gaps) as string[],
  modelo: row.model,
  versaoPrompt: row.promptVersion,
});

const columns = {
  article: articles,
  script: scripts,
  sourceName: sources.name,
};

const MAX_STORIES = 200;

const toStory = (row: { article: typeof articles.$inferSelect; script: ScriptRow | null; sourceName: string }, withBody: boolean): StoryDto => ({
  id: row.article.id,
  titulo: row.article.title,
  fonteId: row.article.sourceId,
  fonteNome: row.sourceName,
  link: row.article.link,
  hora: row.article.publishedAt,
  status: row.script?.status ?? 'novo',
  roteiro: row.script ? toScriptDto(row.script) : null,
  ...(withBody ? { original: row.article.body } : {}),
});

/** Notícias da workspace, da mais recente para a mais antiga, com o roteiro quando existe. */
export async function listStories(db: AppDb, workspaceId: string): Promise<StoryDto[]> {
  const rows = await db
    .select(columns)
    .from(articles)
    .innerJoin(sources, eq(sources.id, articles.sourceId))
    .leftJoin(scripts, eq(scripts.articleId, articles.id))
    .where(eq(articles.workspaceId, workspaceId))
    .orderBy(desc(articles.publishedAt))
    .limit(MAX_STORIES);
  return rows.map((row) => toStory(row, false));
}

export async function getStory(db: AppDb, workspaceId: string, articleId: string): Promise<StoryDto | null> {
  const row = await db
    .select(columns)
    .from(articles)
    .innerJoin(sources, eq(sources.id, articles.sourceId))
    .leftJoin(scripts, eq(scripts.articleId, articles.id))
    .where(and(eq(articles.id, articleId), eq(articles.workspaceId, workspaceId)))
    .get();
  return row ? toStory(row, true) : null;
}
