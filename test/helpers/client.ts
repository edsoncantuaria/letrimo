import { createApp } from '../../src/lib/server/app';
import type { Env } from '../../src/lib/server/env';
import type { World } from './fakes';

export interface Reply<T = Record<string, unknown>> {
  status: number;
  body: T;
  headers: Headers;
  text: string;
}

/** Cliente de teste: guarda o cookie de sessão e chama a API como o navegador chamaria. */
export class Client {
  private cookie = '';
  ip = '1.1.1.1';
  /** Cookie de idioma da interface; sem ele a API usa o padrão. */
  lang?: string;
  private readonly app;

  constructor(
    private readonly env: Env,
    world: World,
  ) {
    this.app = createApp(world.deps);
  }

  async call<T = Record<string, unknown>>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Reply<T>> {
    const response = await this.app.request(
      `http://letrimo.test/api${path}`,
      {
        method,
        headers: {
          'content-type': 'application/json',
          cookie: this.lang ? `${this.cookie}; letrimo_lang=${this.lang}` : this.cookie,
          'cf-connecting-ip': this.ip,
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      this.env,
    );
    const set = response.headers.get('set-cookie');
    if (set?.startsWith('letrimo_session=')) this.cookie = set.split(';')[0] ?? '';
    const text = await response.text();
    let parsed: unknown = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = {};
    }
    return { status: response.status, body: parsed as T, headers: response.headers, text };
  }

  get = <T = Record<string, unknown>>(path: string) => this.call<T>('GET', path);
  post = <T = Record<string, unknown>>(path: string, body?: unknown) =>
    this.call<T>('POST', path, body ?? {});
  put = <T = Record<string, unknown>>(path: string, body: unknown) =>
    this.call<T>('PUT', path, body);
  patch = <T = Record<string, unknown>>(path: string, body: unknown) =>
    this.call<T>('PATCH', path, body);
  del = <T = Record<string, unknown>>(path: string) => this.call<T>('DELETE', path);

  async signUp(email: string, nome = 'Maria Souza', senha = 'senha-de-teste-123'): Promise<Reply> {
    return this.post('/auth/registrar', { nome, email, senha, termos: true });
  }
}
