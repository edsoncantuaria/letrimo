import { stripMarks } from '../../shared/script';
import type { Env } from '../env';

const DEFAULT_BASE = 'https://api.telegram.org';
const MAX_MESSAGE = 4096;

export class TelegramError extends Error {
  constructor(
    readonly code:
      'telegram_nao_configurado' | 'canal_invalido' | 'sem_permissao' | 'telegram_indisponivel',
    message: string,
  ) {
    super(message);
  }
}

interface ApiReply<T> {
  ok: boolean;
  result?: T;
  description?: string;
}

async function call<T>(
  fetchFn: typeof fetch,
  env: Env,
  method: string,
  payload: object = {},
): Promise<T> {
  if (!env.TELEGRAM_BOT_TOKEN)
    throw new TelegramError(
      'telegram_nao_configurado',
      'O bot do Telegram não está configurado (TELEGRAM_BOT_TOKEN).',
    );
  let reply: ApiReply<T>;
  try {
    const response = await fetchFn(
      `${env.TELEGRAM_API_BASE ?? DEFAULT_BASE}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      },
    );
    reply = (await response.json()) as ApiReply<T>;
  } catch {
    throw new TelegramError('telegram_indisponivel', 'Não foi possível falar com o Telegram.');
  }
  if (!reply.ok || reply.result === undefined)
    throw new TelegramError('canal_invalido', reply.description ?? 'O Telegram recusou o pedido.');
  return reply.result;
}

export interface ChannelInfo {
  chatId: string;
  title: string;
}

/** Confere que o canal existe e que o bot é administrador com permissão de publicar. */
export async function verifyChannel(
  fetchFn: typeof fetch,
  env: Env,
  handle: string,
): Promise<ChannelInfo> {
  const bot = await call<{ id: number }>(fetchFn, env, 'getMe');
  const chat = await call<{ id: number; title?: string; type: string }>(fetchFn, env, 'getChat', {
    chat_id: handle,
  });
  if (chat.type !== 'channel')
    throw new TelegramError('canal_invalido', 'O endereço informado não é um canal.');
  const member = await call<{ status: string; can_post_messages?: boolean }>(
    fetchFn,
    env,
    'getChatMember',
    { chat_id: chat.id, user_id: bot.id },
  );
  const canPost =
    member.status === 'creator' ||
    (member.status === 'administrator' && member.can_post_messages !== false);
  if (!canPost)
    throw new TelegramError(
      'sem_permissao',
      'O bot do Letrimo precisa ser administrador do canal, com permissão de publicar.',
    );
  return { chatId: String(chat.id), title: chat.title ?? handle };
}

export interface MessageParts {
  title: string;
  sentences: string[];
  hashtags: string[];
  sourceName: string;
  link: string;
}

export interface MessagePrefs {
  hashtagsOn: boolean;
  footerOn: boolean;
}

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texto final em HTML do Telegram: título, roteiro, hashtags e rodapé (os dois últimos opcionais). */
export function formatMessage(parts: MessageParts, prefs: MessagePrefs): string {
  const blocks = [
    `<b>${escapeHtml(parts.title)}</b>`,
    escapeHtml(parts.sentences.map(stripMarks).join(' ')),
  ];
  if (prefs.hashtagsOn && parts.hashtags.length) blocks.push(escapeHtml(parts.hashtags.join(' ')));
  if (prefs.footerOn)
    blocks.push(`Fonte: <a href="${escapeHtml(parts.link)}">${escapeHtml(parts.sourceName)}</a>`);
  const text = blocks.join('\n\n');
  return text.length <= MAX_MESSAGE ? text : `${text.slice(0, MAX_MESSAGE - 1)}…`;
}

export async function sendChannelMessage(
  fetchFn: typeof fetch,
  env: Env,
  chatId: string,
  html: string,
  linkPreview: boolean,
): Promise<string> {
  const message = await call<{ message_id: number }>(fetchFn, env, 'sendMessage', {
    chat_id: chatId,
    text: html,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: !linkPreview },
  });
  return String(message.message_id);
}
