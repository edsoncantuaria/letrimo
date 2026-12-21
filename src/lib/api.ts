import { messageFor } from './shared/errors';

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
  mensagem?: string;
  campos?: Record<string, string>;
}

/** Chama a API do Letrimo. Em erro lança ApiError com código, mensagem humana e erros por campo. */
export async function api<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'sem_conexao',
      'Sem conexão com o servidor. Confira a internet e tente de novo.',
    );
  }
  if (response.status === 401 && !path.startsWith('/auth/')) {
    window.location.assign(`/entrar?voltar=${encodeURIComponent(window.location.pathname)}`);
    throw new ApiError('nao_autenticado', messageFor('nao_autenticado'), {}, 401);
  }
  const data = (await response.json().catch(() => ({}))) as T & ErrorBody;
  if (!response.ok) {
    const code = data.erro ?? 'erro_interno';
    throw new ApiError(code, data.mensagem ?? messageFor(code), data.campos ?? {}, response.status);
  }
  return data;
}

export const get = <T>(path: string): Promise<T> => api<T>('GET', path);
export const post = <T = Record<string, unknown>>(path: string, body: unknown = {}): Promise<T> =>
  api<T>('POST', path, body);
export const put = <T = Record<string, unknown>>(path: string, body: unknown): Promise<T> =>
  api<T>('PUT', path, body);
export const patch = <T = Record<string, unknown>>(path: string, body: unknown): Promise<T> =>
  api<T>('PATCH', path, body);
export const del = <T = Record<string, unknown>>(path: string): Promise<T> =>
  api<T>('DELETE', path);

export const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : 'Algo deu errado. Tente de novo.';
