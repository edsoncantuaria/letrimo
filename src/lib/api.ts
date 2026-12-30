import { DICTIONARIES, type Key, t } from './i18n';
import { translateFields } from './forms';

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
    readonly status = 0,
  ) {
    super(message);
  }
}

interface ErrorBody {
  erro?: string;
  campos?: Record<string, string>;
}

/** O código do erro escolhe o texto no idioma ativo; o `mensagem` da API é ignorado. */
const messageFor = (code: string): string => {
  const key = `error.${code}`;
  return t(key in DICTIONARIES.en ? (key as Key) : 'error.fallback');
};

/** Uma leitura por vez: cada chamada cancela a anterior, e a resposta antiga não vence a nova. */
export function latest(): () => AbortSignal {
  let controller: AbortController | undefined;
  return () => {
    controller?.abort();
    controller = new AbortController();
    return controller.signal;
  };
}

/** Leitura substituída por outra mais recente: não é erro para mostrar. */
export const isAbort = (error: unknown): boolean =>
  error instanceof ApiError && error.code === 'cancelada';

const aborted = (): ApiError => new ApiError('cancelada', 'aborted');

/** Chama a API do Letrimo. Em erro lança ApiError com código, mensagem humana e erros por campo. */
export async function api<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch {
    if (signal?.aborted) throw aborted();
    throw new ApiError('sem_conexao', messageFor('sem_conexao'));
  }
  if (response.status === 401 && !path.startsWith('/auth/')) {
    window.location.assign(`/entrar?voltar=${encodeURIComponent(window.location.pathname)}`);
    throw new ApiError('nao_autenticado', messageFor('nao_autenticado'), {}, 401);
  }
  const data = (await response.json().catch(() => ({}))) as T & ErrorBody;
  if (signal?.aborted) throw aborted();
  if (!response.ok) {
    const code = data.erro ?? 'erro_interno';
    throw new ApiError(code, messageFor(code), translateFields(data.campos ?? {}), response.status);
  }
  return data;
}

export const get = <T>(path: string, signal?: AbortSignal): Promise<T> =>
  api<T>('GET', path, undefined, signal);
export const post = <T = Record<string, unknown>>(path: string, body: unknown = {}): Promise<T> =>
  api<T>('POST', path, body);
export const put = <T = Record<string, unknown>>(path: string, body: unknown): Promise<T> =>
  api<T>('PUT', path, body);
export const patch = <T = Record<string, unknown>>(path: string, body: unknown): Promise<T> =>
  api<T>('PATCH', path, body);
export const del = <T = Record<string, unknown>>(path: string): Promise<T> =>
  api<T>('DELETE', path);

export const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : t('error.fallback');
