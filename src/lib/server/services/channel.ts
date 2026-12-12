import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { channelPrefsInput } from '../../shared/validators';
import type { AppDb } from '../db/client';
import { channels } from '../db/schema';
import type { Deps } from '../deps';
import type { Env } from '../env';
import { TelegramError, verifyChannel } from '../providers/telegram';

export type ChannelRow = typeof channels.$inferSelect;

export interface ChannelDto {
  canal: string;
  linkPreview: boolean;
  hashtagsOn: boolean;
  footerOn: boolean;
}

export const toChannelDto = (row: ChannelRow): ChannelDto => ({
  canal: row.handle,
  linkPreview: row.linkPreview,
  hashtagsOn: row.hashtagsOn,
  footerOn: row.footerOn,
});

export const getChannel = (db: AppDb, workspaceId: string): Promise<ChannelRow | undefined> =>
  db.select().from(channels).where(eq(channels.workspaceId, workspaceId)).get();

/** Conecta (ou troca) o canal depois de conferir no Telegram que o bot pode publicar nele. */
export async function connectChannel(
  db: AppDb,
  env: Env,
  deps: Deps,
  workspaceId: string,
  handle: string,
): Promise<ChannelRow | 'canal_em_uso'> {
  const info = await verifyChannel(deps.fetch, env, handle);
  const owner = await db.select().from(channels).where(eq(channels.chatId, info.chatId)).get();
  if (owner && owner.workspaceId !== workspaceId) return 'canal_em_uso';
  const current = await getChannel(db, workspaceId);
  const row: ChannelRow = {
    workspaceId,
    handle,
    chatId: info.chatId,
    linkPreview: current?.linkPreview ?? true,
    hashtagsOn: current?.hashtagsOn ?? true,
    footerOn: current?.footerOn ?? true,
    createdAt: current?.createdAt ?? deps.now(),
  };
  await db
    .insert(channels)
    .values(row)
    .onConflictDoUpdate({
      target: channels.workspaceId,
      set: { handle: row.handle, chatId: row.chatId },
    });
  return row;
}

/** Reconfere a conexão atual. Lança TelegramError com o motivo quando falha. */
export async function testChannel(
  db: AppDb,
  env: Env,
  deps: Deps,
  workspaceId: string,
): Promise<void> {
  const channel = await getChannel(db, workspaceId);
  if (!channel) throw new TelegramError('canal_invalido', 'Nenhum canal conectado.');
  await verifyChannel(deps.fetch, env, channel.handle);
}

export async function updatePrefs(
  db: AppDb,
  workspaceId: string,
  prefs: z.infer<typeof channelPrefsInput>,
): Promise<ChannelRow | undefined> {
  const current = await getChannel(db, workspaceId);
  if (!current) return undefined;
  const next = { ...prefs };
  if (Object.keys(next).length)
    await db.update(channels).set(next).where(eq(channels.workspaceId, workspaceId));
  return { ...current, ...next };
}
