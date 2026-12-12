import type { Deps } from '../../src/lib/server/deps';
import type { Mail } from '../../src/lib/server/providers/smtp';

export interface Call {
  url: string;
  method: string;
  body: unknown;
}

type Handler = (call: Call) => Response | Promise<Response>;

export interface World {
  deps: Deps;
  calls: Call[];
  mails: Mail[];
  clock: { now: number };
  /** Registra a resposta para URLs que começam com `prefix`. A última registrada vence. */
  route: (prefix: string, handler: Handler) => void;
  mailOk: { value: boolean };
}

export const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

export const FEED_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Gazeta de Teste</title>
<item><title>Prefeitura anuncia ciclovia de 12 km</title><link>https://gazeta.example/ciclovia</link><guid>g-1</guid><pubDate>Tue, 08 Dec 2026 09:12:00 GMT</pubDate>
<description><![CDATA[<p>A prefeitura anunciou uma ciclovia de 12 km. A obra começa em março.</p>]]></description></item>
<item><title>Ponte será interditada por 40 dias</title><link>https://gazeta.example/ponte</link><guid>g-2</guid><pubDate>Tue, 08 Dec 2026 08:00:00 GMT</pubDate>
<description>Reforma da ponte do Rio Claro, com desvio pela avenida Beira-Rio.</description></item>
</channel></rss>`;

export const AI_REPLY = {
  resumo: 'A prefeitura prevê uma ciclovia de 12 km. A matéria não informa o prazo.',
  frases: [
    'A prefeitura anunciou uma ciclovia de doze quilômetros.',
    'A obra deve começar em março, segundo a Gazeta de Teste.',
    'O prazo de conclusão é [[não informado]] na matéria.',
    'O trajeto liga o centro à rodoviária.',
  ],
  hashtags: ['Ciclovia', '#Mobilidade'],
  lacunas: ['Prazo de conclusão'],
};

/** Mundo falso: relógio controlável, e-mails capturados e um roteador de URLs no lugar da rede. */
export function createWorld(start = Date.UTC(2026, 11, 11, 12, 0, 0)): World {
  const handlers: [string, Handler][] = [];
  const calls: Call[] = [];
  const mails: Mail[] = [];
  const clock = { now: start };
  const mailOk = { value: true };
  const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    const call = { url, method: init?.method ?? 'GET', body };
    calls.push(call);
    const match = [...handlers].reverse().find(([prefix]) => url.startsWith(prefix));
    return match ? match[1](call) : new Response('sem rota de teste', { status: 599 });
  };
  const deps: Deps = {
    fetch: fakeFetch as typeof fetch,
    mail: async (_env, mail) => {
      if (mailOk.value) mails.push(mail);
      return mailOk.value;
    },
    now: () => clock.now,
  };
  return {
    deps,
    calls,
    mails,
    clock,
    mailOk,
    route: (prefix, handler) => handlers.push([prefix, handler]),
  };
}
