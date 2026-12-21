import { and, eq } from 'drizzle-orm';
import { MAX_SECONDS, pieces, totalSeconds } from '../../shared/script';
import { PROMPT_VERSION } from '../ai/prompt';
import { generateScript } from '../ai/openrouter';
import type { AppDb } from '../db/client';
import { articles, publications, scripts } from '../db/schema';
import type { Deps } from '../deps';
import type { Env } from '../env';
import { hit } from '../http/rate-limit';
import { newId } from '../lib/crypto';
import { MINUTE } from '../lib/time';
import { getWorkspace, hasAccess, limitsOf, usageOf } from './entitlement';

const GENERATE_LIMIT = { max: 20, windowMs: MINUTE };

export type ActionError =
  'nao_encontrada' | 'estado_invalido' | 'plano_expirado' | 'limite_do_plano' | 'muitas_tentativas';

type ScriptRow = typeof scripts.$inferSelect;

export const findScript = (
  db: AppDb,
  workspaceId: string,
  articleId: string,
): Promise<ScriptRow | undefined> =>
  db
    .select()
    .from(scripts)
    .where(and(eq(scripts.articleId, articleId), eq(scripts.workspaceId, workspaceId)))
    .get();

/** Tira da fila de envio (e agenda) qualquer publicação ainda não enviada deste roteiro. */
export async function dequeue(db: AppDb, scriptId: string): Promise<void> {
  const open = await db
    .select()
    .from(publications)
    .where(eq(publications.scriptId, scriptId))
    .all();
  for (const row of open.filter((p) => p.status === 'pendente' || p.status === 'agendado')) {
    await db.delete(publications).where(eq(publications.id, row.id));
  }
}

/** Gera (ou gera de novo) o roteiro de uma notícia. Roteiros publicados não são substituídos. */
export async function generate(
  db: AppDb,
  env: Env,
  deps: Deps,
  workspaceId: string,
  articleId: string,
): Promise<{ id: string } | ActionError> {
  const now = deps.now();
  const row = await db
    .select({ title: articles.title, body: articles.body, sourceName: articles.sourceName })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.workspaceId, workspaceId)))
    .get();
  if (!row) return 'nao_encontrada';
  const workspace = await getWorkspace(db, workspaceId);
  if (!hasAccess(workspace, now)) return 'plano_expirado';
  const existing = await findScript(db, workspaceId, articleId);
  if (existing?.status === 'publicado') return 'estado_invalido';
  if (!existing && (await usageOf(db, workspaceId, now)).scripts >= limitsOf(workspace).scripts)
    return 'limite_do_plano';
  if (!(await hit(db, `gerar:${workspaceId}`, GENERATE_LIMIT, now))) return 'muitas_tentativas';
  const made = await generateScript(
    deps.fetch,
    env,
    { title: row.title, body: row.body, sourceName: row.sourceName },
    workspace.tone,
  );
  const values = {
    status: 'rascunho' as const,
    summary: made.summary,
    sentences: JSON.stringify(made.sentences),
    gaps: JSON.stringify(made.gaps),
    hashtags: made.hashtags.join(' '),
    model: made.model,
    promptVersion: PROMPT_VERSION,
    tone: workspace.tone,
    updatedAt: now,
  };
  if (existing) {
    await dequeue(db, existing.id);
    await db.update(scripts).set(values).where(eq(scripts.id, existing.id));
    return { id: existing.id };
  }
  const id = newId();
  await db.insert(scripts).values({ id, articleId, workspaceId, createdAt: now, ...values });
  return { id };
}

export async function editSentences(
  db: AppDb,
  workspaceId: string,
  articleId: string,
  sentences: string[],
  now: number,
): Promise<{ avisoDuracao: boolean } | ActionError> {
  const script = await findScript(db, workspaceId, articleId);
  if (!script) return 'nao_encontrada';
  if (script.status === 'publicado') return 'estado_invalido';
  await dequeue(db, script.id);
  // Preencher ou apagar uma frase resolve as lacunas dela: a lista guarda só o que continua ausente.
  const gaps = sentences.flatMap((sentence) =>
    pieces(sentence)
      .filter((piece) => piece.gap)
      .map((piece) => piece.text),
  );
  await db
    .update(scripts)
    .set({
      sentences: JSON.stringify(sentences),
      gaps: JSON.stringify(gaps),
      status: script.status === 'aprovado' ? 'revisao' : script.status,
      updatedAt: now,
    })
    .where(eq(scripts.id, script.id));
  return { avisoDuracao: totalSeconds(sentences) > MAX_SECONDS };
}

export async function editHashtags(
  db: AppDb,
  workspaceId: string,
  articleId: string,
  hashtags: string,
  now: number,
): Promise<'ok' | ActionError> {
  const script = await findScript(db, workspaceId, articleId);
  if (!script) return 'nao_encontrada';
  if (script.status === 'publicado') return 'estado_invalido';
  await db
    .update(scripts)
    .set({ hashtags: hashtags.split(/\s+/).filter(Boolean).join(' '), updatedAt: now })
    .where(eq(scripts.id, script.id));
  return 'ok';
}

const FLOW: Record<'revisao' | 'aprovado', ScriptRow['status'][]> = {
  revisao: ['rascunho'],
  aprovado: ['revisao'],
};

/** Avança o roteiro: rascunho → revisão → aprovado (que entra na fila de envio). */
export async function advance(
  db: AppDb,
  workspaceId: string,
  articleId: string,
  to: 'revisao' | 'aprovado',
  now: number,
): Promise<'ok' | ActionError> {
  const script = await findScript(db, workspaceId, articleId);
  if (!script) return 'nao_encontrada';
  if (!FLOW[to].includes(script.status)) return 'estado_invalido';
  await db.update(scripts).set({ status: to, updatedAt: now }).where(eq(scripts.id, script.id));
  if (to === 'aprovado')
    await db
      .insert(publications)
      .values({ id: newId(), workspaceId, scriptId: script.id, createdAt: now });
  return 'ok';
}

export async function discard(
  db: AppDb,
  workspaceId: string,
  articleId: string,
): Promise<'ok' | ActionError> {
  const script = await findScript(db, workspaceId, articleId);
  if (!script) return 'nao_encontrada';
  if (script.status === 'publicado') return 'estado_invalido';
  await db.delete(publications).where(eq(publications.scriptId, script.id));
  await db.delete(scripts).where(eq(scripts.id, script.id));
  return 'ok';
}
