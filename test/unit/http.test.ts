import { Hono } from 'hono';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, get, isAbort, latest } from '../../src/lib/api';
import { clientIp } from '../../src/lib/server/http/body';
import { isTestPayment } from '../../src/lib/server/providers/mercadopago';
import type { Env } from '../../src/lib/server/env';

const ipOf = async (headers: Record<string, string>): Promise<string> => {
  const app = new Hono().get('/', (c) => c.text(clientIp(c)));
  return (await app.request('/', { headers })).text();
};

describe('clientIp', () => {
  it('prefere cf-connecting-ip', async () => {
    expect(await ipOf({ 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' })).toBe(
      '1.2.3.4',
    );
  });
  it('usa a entrada mais à direita de x-forwarded-for', async () => {
    expect(await ipOf({ 'x-forwarded-for': '6.6.6.6, 7.7.7.7, 8.8.8.8' })).toBe('8.8.8.8');
  });
  it('sem cabeçalho devolve 0.0.0.0', async () => {
    expect(await ipOf({})).toBe('0.0.0.0');
  });
});

describe('isTestPayment', () => {
  const env = (token?: string, base?: string): Env =>
    ({ MERCADOPAGO_ACCESS_TOKEN: token, MERCADOPAGO_API_BASE: base }) as Env;

  it('token TEST- é teste', () => {
    expect(isTestPayment(env('TEST-abc'))).toBe(true);
  });
  it('stub local é teste', () => {
    expect(isTestPayment(env('mp-e2e', 'http://127.0.0.1:28791/mp'))).toBe(true);
    expect(isTestPayment(env('mp-e2e', 'http://localhost:1/mp'))).toBe(true);
  });
  it('token de produção não é teste', () => {
    expect(isTestPayment(env('APP_USR-abc'))).toBe(false);
  });
  it('sem token não é teste', () => {
    expect(isTestPayment(env(undefined, 'http://127.0.0.1/mp'))).toBe(false);
  });
});

describe('api: leituras e rede', () => {
  afterEach(() => vi.unstubAllGlobals());

  const hanging = (): void => {
    vi.stubGlobal(
      'fetch',
      (_url: string, init: RequestInit) =>
        new Promise((resolve, reject) => {
          const signal = init.signal!;
          if (signal.aborted) return reject(new Error('abortada'));
          signal.addEventListener('abort', () => reject(new Error('abortada')));
          setTimeout(() => resolve(new Response('{"n":1}')), 5);
        }),
    );
  };

  it('a leitura nova cancela a antiga', async () => {
    hanging();
    const next = latest();
    const antiga = get('/a', next()).catch((error: unknown) => error);
    const nova = get<{ n: number }>('/a', next());
    expect(isAbort(await antiga)).toBe(true);
    expect(await nova).toEqual({ n: 1 });
  });

  it('falha de rede vira sem_conexao e não redireciona para o login', async () => {
    const assign = vi.fn();
    vi.stubGlobal('window', { location: { assign, pathname: '/pauta' } });
    vi.stubGlobal('fetch', () => Promise.reject(new Error('rede')));
    const error = await get('/me').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe('sem_conexao');
    expect(assign).not.toHaveBeenCalled();
  });
});
