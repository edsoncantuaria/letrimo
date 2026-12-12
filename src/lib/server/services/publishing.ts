import { and, desc, eq, inArray, lte } from 'drizzle-orm';
import { articles, publications, scripts } from '../db/schema';
import type { AppDb } from '../db/client';
import type { Deps } from '../deps';
import type { Env } from '../env';
import { TelegramError, formatMessage, sendChannelMessage } from '../providers/telegram';
import { getChannel } from './channel';
import { dequeue } from './script-actions';
import { toScriptDto } from './stories';

type PublicationRow = typeof publications.$inferSelect;

export type PublishError = 'nao_encontrada' | 'estado_invalido' | 'sem_canal' | 'horario_passado';

export interface OutputItem {
  id: string;
  noticiaId: string;
  titulo: string;
  fonteNome: string;
  status: PublicationRow['status'];
  agendadoPara: number | null;
  enviadoEm: number | null;
  mensagem: string | null;
  erro: string | null;
  link: string;
  resumo: string;
  frases: string[];
  hashtags: string[];
}

const joined = (db: AppDb) =>
  db
    .select({ pub: publications, script: scripts, article: articles })
    .from(publications)
    .innerJoin(scripts, eq(scripts.id, publications.scriptId))
    .innerJoin(articles, eq(articles.id, scripts.articleId));

type Joined = Awaited<ReturnType<ReturnType<typeof joined>['all']>>[number];

const toItem = (row: Joined): OutputItem => {
  const script = toScriptDto(row.script);
  return {
    id: row.pub.id,
    noticiaId: row.article.id,
    titulo: row.article.title,
    fonteNome: row.article.sourceName,
    status: row.pub.status,
    agendadoPara: row.pub.scheduledAt,
    enviadoEm: row.pub.sentAt,
    mensagem: row.pub.messageId,
    erro: row.pub.error,
    link: row.article.link,
    resumo: script.resumo,
    frases: script.frases,
    hashtags: script.hashtags,
  };
};

export async function listOutput(
  db: AppDb,
  workspaceId: string,
): Promise<{ fila: OutputItem[]; historico: OutputItem[] }> {
  const rows = await joined(db)
    .where(eq(publications.workspaceId, workspaceId))
    .orderBy(desc(publications.createdAt))
    .all();
  const items = rows.map(toItem);
  return {
    fila: items.filter(
      (i) => i.status === 'pendente' || i.status === 'agendado' || i.status === 'enviando',
    ),
    historico: items
      .filter((i) => i.status === 'publicado' || i.status === 'falha')
      .sort((a, b) => (b.enviadoEm ?? 0) - (a.enviadoEm ?? 0)),
  };
}

const find = (db: AppDb, workspaceId: string, id: string): Promise<Joined | undefined> =>
  joined(db)
    .where(and(eq(publications.id, id), eq(publications.workspaceId, workspaceId)))
    .get();

/** Envia a publicação ao canal. Grava o resultado (publicado ou falha) e devolve o item atualizado. */
async function deliver(db: AppDb, env: Env, deps: Deps, row: Joined): Promise<'ok' | 'falha'> {
  const now = deps.now();
  const channel = await getChannel(db, row.pub.workspaceId);
  try {
    if (!channel) throw new TelegramError('canal_invalido', 'Nenhum canal do Telegram conectado.');
    const item = toItem(row);
    const html = formatMessage(
      {
        title: item.titulo,
        sentences: item.frases,
        hashtags: item.hashtags,
        sourceName: item.fonteNome,
        link: item.link,
      },
      { hashtagsOn: channel.hashtagsOn, footerOn: channel.footerOn },
    );
    const messageId = await sendChannelMessage(
      deps.fetch,
      env,
      channel.chatId,
      html,
      channel.linkPreview,
    );
    await db
      .update(publications)
      .set({ status: 'publicado', sentAt: now, messageId, error: null })
      .where(eq(publications.id, row.pub.id));
    await db
      .update(scripts)
      .set({ status: 'publicado', updatedAt: now })
      .where(eq(scripts.id, row.script.id));
    return 'ok';
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha desconhecida ao publicar.';
    await db
      .update(publications)
      .set({ status: 'falha', sentAt: now, error: message })
      .where(eq(publications.id, row.pub.id));
    await db
      .update(scripts)
      .set({ status: 'falha', updatedAt: now })
      .where(eq(scripts.id, row.script.id));
    return 'falha';
  }
}

/** Reserva a publicação para envio; só quem consegue a reserva envia (evita duplicar no cron). */
async function claim(db: AppDb, id: string, from: PublicationRow['status'][]): Promise<boolean> {
  const taken = await db
    .update(publications)
    .set({ status: 'enviando' })
    .where(and(eq(publications.id, id), inArray(publications.status, from)))
    .returning({ id: publications.id });
  return taken.length > 0;
}

export async function sendNow(
  db: AppDb,
  env: Env,
  deps: Deps,
  workspaceId: string,
  id: string,
): Promise<{ resultado: 'ok' | 'falha' } | PublishError> {
  const row = await find(db, workspaceId, id);
  if (!row) return 'nao_encontrada';
  if (!(await getChannel(db, workspaceId))) return 'sem_canal';
  if (!(await claim(db, id, ['pendente', 'agendado', 'falha']))) return 'estado_invalido';
  const fresh = await find(db, workspaceId, id);
  return { resultado: fresh ? await deliver(db, env, deps, fresh) : 'falha' };
}

export async function schedule(
  db: AppDb,
  workspaceId: string,
  id: string,
  when: number,
  now: number,
): Promise<'ok' | PublishError> {
  const row = await find(db, workspaceId, id);
  if (!row) return 'nao_encontrada';
  if (row.pub.status !== 'pendente' && row.pub.status !== 'agendado') return 'estado_invalido';
  if (when <= now) return 'horario_passado';
  await db
    .update(publications)
    .set({ status: 'agendado', scheduledAt: when })
    .where(eq(publications.id, id));
  return 'ok';
}

export async function cancelSchedule(
  db: AppDb,
  workspaceId: string,
  id: string,
): Promise<'ok' | PublishError> {
  const row = await find(db, workspaceId, id);
  if (!row) return 'nao_encontrada';
  if (row.pub.status !== 'agendado') return 'estado_invalido';
  await db
    .update(publications)
    .set({ status: 'pendente', scheduledAt: null })
    .where(eq(publications.id, id));
  return 'ok';
}

/** Tira da fila: o roteiro volta para a revisão na Cabine. */
export async function removeFromQueue(
  db: AppDb,
  workspaceId: string,
  id: string,
  now: number,
): Promise<'ok' | PublishError> {
  const row = await find(db, workspaceId, id);
  if (!row) return 'nao_encontrada';
  if (row.pub.status !== 'pendente' && row.pub.status !== 'agendado') return 'estado_invalido';
  await dequeue(db, row.script.id);
  await db
    .update(scripts)
    .set({ status: 'revisao', updatedAt: now })
    .where(eq(scripts.id, row.script.id));
  return 'ok';
}

/** Envia os agendamentos vencidos (cron). Devolve quantos foram enviados e quantos falharam. */
export async function publishDue(
  db: AppDb,
  env: Env,
  deps: Deps,
): Promise<{ enviados: number; falhas: number }> {
  const due = await db
    .select({ id: publications.id })
    .from(publications)
    .where(and(eq(publications.status, 'agendado'), lte(publications.scheduledAt, deps.now())))
    .limit(20);
  const result = { enviados: 0, falhas: 0 };
  for (const { id } of due) {
    if (!(await claim(db, id, ['agendado']))) continue;
    const row = await joined(db).where(eq(publications.id, id)).get();
    if (!row) continue;
    result[(await deliver(db, env, deps, row)) === 'ok' ? 'enviados' : 'falhas'] += 1;
  }
  return result;
}
