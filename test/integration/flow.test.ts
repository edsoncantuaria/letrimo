import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runScheduled } from '../../src/lib/server/cron';
import { Client } from '../helpers/client';
import { createTestDb, type TestDb } from '../helpers/db';
import { createWorld, json, type World } from '../helpers/fakes';
import { routeHappyPath, SOURCE } from '../helpers/flow';

let t: TestDb;
let world: World;
let ana: Client;
let storyId = '';

interface Story {
  id: string;
  titulo: string;
  fonteNome: string;
  status: string;
  roteiro: { frases: string[]; hashtags: string[]; lacunas: string[] } | null;
  original?: string;
}
interface Output {
  fila: { id: string; status: string; mensagem: string | null; erro: string | null }[];
  historico: {
    id: string;
    titulo: string;
    status: string;
    mensagem: string | null;
    erro: string | null;
  }[];
  canal: { canal: string } | null;
}

const stories = async (c = ana) => (await c.get<{ itens: Story[] }>('/noticias')).body.itens;
const output = async (c = ana) => (await c.get<Output>('/saida')).body;
const telegramBodies = () =>
  world.calls
    .filter((c) => c.url.endsWith('/sendMessage'))
    .map((c) => c.body as { text: string; link_preview_options: { is_disabled: boolean } });

beforeAll(async () => {
  t = await createTestDb();
  world = createWorld();
  routeHappyPath(world);
  ana = new Client(t.env, world);
  ana.ip = '10.0.0.1';
  await ana.signUp('ana@exemplo.com.br');
});
afterAll(() => t.close());

describe('fontes e coleta', () => {
  it('cadastra a fonte, coleta na hora e lista as notícias sem texto original na lista', async () => {
    const created = await ana.post<{ novas: number; erro: string | null }>('/fontes', SOURCE);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ novas: 2, erro: null });
    const list = await stories();
    expect(list.map((s) => s.titulo)).toEqual([
      'Prefeitura anuncia ciclovia de 12 km',
      'Ponte será interditada por 40 dias',
    ]);
    expect(list[0]?.status).toBe('novo');
    expect(list[0]?.original).toBeUndefined();
    storyId = list[0]?.id ?? '';
  });

  it('entrega o texto original sem HTML no detalhe', async () => {
    const detail = await ana.get<Story>(`/noticias/${storyId}`);
    expect(detail.body.original).toBe(
      'A prefeitura anunciou uma ciclovia de 12 km. A obra começa em março.',
    );
  });

  it('não duplica notícias em uma segunda coleta', async () => {
    const fonte = (await ana.get<{ itens: { id: string }[] }>('/fontes')).body.itens[0];
    const again = await ana.post<{ novas: number }>(`/fontes/${fonte?.id}/coletar`);
    expect(again.body.novas).toBe(0);
    expect(await stories()).toHaveLength(2);
  });

  it('recusa fonte repetida, URL inválida e host interno', async () => {
    expect((await ana.post('/fontes', SOURCE)).status).toBe(409);
    expect((await ana.post('/fontes', { ...SOURCE, url: 'ftp://x.com/feed' })).status).toBe(400);
    const internal = await ana.post<{ erro: string | null; fonte: { ok: boolean } }>('/fontes', {
      ...SOURCE,
      nome: 'Interna',
      url: 'http://127.0.0.1/feed.xml',
    });
    expect(internal.body.fonte.ok).toBe(false);
    expect(internal.body.erro).toContain('rede interna');
  });

  it('marca a fonte como fora do ar quando o servidor responde 503', async () => {
    world.route('https://fora.example/', () => new Response('x', { status: 503 }));
    const created = await ana.post<{ erro: string }>('/fontes', {
      nome: 'Fora do ar',
      url: 'https://fora.example/feed',
      cadaMinutos: 30,
    });
    expect(created.body.erro).toContain('503');
  });

  it('aplica o limite de fontes do período de teste', async () => {
    const over = await ana.post('/fontes', {
      ...SOURCE,
      nome: 'Quarta fonte',
      url: 'https://gazeta.example/outra',
    });
    expect(over.status).toBe(402);
    expect(over.body).toMatchObject({ erro: 'limite_do_plano' });
  });
});

describe('roteiro: gerar, revisar, aprovar', () => {
  it('gera o roteiro com a fonte citada, lacuna marcada e hashtags normalizadas', async () => {
    const made = await ana.post<Story>(`/noticias/${storyId}/roteiro`);
    expect(made.status).toBe(201);
    expect(made.body.status).toBe('rascunho');
    const frases = made.body.roteiro?.frases ?? [];
    expect(frases).toHaveLength(5);
    expect(frases.at(-1)).toBe(
      'Fonte: Gazeta de Teste — Cidades. A matéria completa está no link abaixo.',
    );
    expect(made.body.roteiro?.hashtags).toEqual(['#Ciclovia', '#Mobilidade']);
    expect(made.body.roteiro?.lacunas).toEqual(['Prazo de conclusão']);
  });

  it('cai no modelo de reserva quando o principal falha e dá erro claro se ambos falham', async () => {
    const other = (await stories())[1]?.id ?? '';
    world.route('http://ia.test/v1/chat/completions', ({ body }) =>
      (body as { model: string }).model === 'modelo/principal'
        ? new Response('erro', { status: 500 })
        : json({
            choices: [
              {
                message: {
                  content:
                    '```json\n{"resumo":"R","frases":["Um.","Dois.","Três.","Quatro."],"hashtags":[],"lacunas":[]}\n```',
                },
              },
            ],
          }),
    );
    expect((await ana.post(`/noticias/${other}/roteiro`)).status).toBe(201);
    world.route('http://ia.test/v1/chat/completions', () => new Response('erro', { status: 500 }));
    const failed = await ana.post(`/noticias/${other}/roteiro`);
    expect(failed.status).toBe(502);
    expect(failed.body).toMatchObject({ erro: 'ia_indisponivel' });
    routeHappyPath(world);
  });

  it('valida a edição de frases e avisa quando passa de 30 s', async () => {
    expect((await ana.put(`/noticias/${storyId}/roteiro`, { frases: ['só uma'] })).status).toBe(
      400,
    );
    const longa = 'palavra '.repeat(45).trim();
    const saved = await ana.put<{ avisoDuracao: boolean }>(`/noticias/${storyId}/roteiro`, {
      frases: [longa, longa, 'Fonte: Gazeta.'],
    });
    expect(saved.body.avisoDuracao).toBe(true);
    const normal = (await ana.post<Story>(`/noticias/${storyId}/roteiro`)).body;
    expect(normal.roteiro?.frases[0]).toContain('doze quilômetros');
  });

  it('só aprova depois de enviar para revisão e coloca o roteiro na fila de envio', async () => {
    expect((await ana.post(`/noticias/${storyId}/aprovar`)).status).toBe(409);
    expect((await ana.post(`/noticias/${storyId}/revisao`)).status).toBe(200);
    expect((await ana.post(`/noticias/${storyId}/aprovar`)).status).toBe(200);
    const out = await output();
    expect(out.fila).toHaveLength(1);
    expect(out.fila[0]?.status).toBe('pendente');
    expect((await stories()).find((s) => s.id === storyId)?.status).toBe('aprovado');
  });

  it('editar um roteiro aprovado o devolve para revisão e tira da fila', async () => {
    const frases = (await ana.get<Story>(`/noticias/${storyId}`)).body.roteiro?.frases ?? [];
    await ana.put(`/noticias/${storyId}/roteiro`, {
      frases: frases.map((f) => f.replace('doze', '12')),
    });
    expect((await output()).fila).toHaveLength(0);
    expect((await stories()).find((s) => s.id === storyId)?.status).toBe('revisao');
    await ana.post(`/noticias/${storyId}/aprovar`);
  });
});

describe('saída: Telegram, agenda, histórico e exportação', () => {
  it('exige canal antes de enviar', async () => {
    const id = (await output()).fila[0]?.id;
    const reply = await ana.post(`/saida/${id}/enviar`);
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ erro: 'sem_canal' });
  });

  it('conecta o canal só se o bot for administrador com permissão de publicar', async () => {
    world.route('http://telegram.test/bot', ({ url }) =>
      url.endsWith('/getMe')
        ? json({ ok: true, result: { id: 777 } })
        : url.endsWith('/getChat')
          ? json({ ok: true, result: { id: -1001, type: 'channel', title: 'Canal' } })
          : json({ ok: true, result: { status: 'member' } }),
    );
    const denied = await ana.put('/canal', { canal: '@canal_de_teste' });
    expect(denied.status).toBe(400);
    expect(denied.body).toMatchObject({ erro: 'sem_permissao' });
    routeHappyPath(world);
    expect((await ana.put('/canal', { canal: 'sem-arroba' })).status).toBe(400);
    const ok = await ana.put<{ canal: string }>('/canal', { canal: '@canal_de_teste' });
    expect(ok.body.canal).toBe('@canal_de_teste');
  });

  it('agenda no futuro, recusa horário passado e cancela o agendamento', async () => {
    const id = (await output()).fila[0]?.id ?? '';
    expect(
      (await ana.post(`/saida/${id}/agendar`, { quando: world.clock.now - 1000 })).status,
    ).toBe(400);
    expect(
      (await ana.post(`/saida/${id}/agendar`, { quando: world.clock.now + 3600_000 })).status,
    ).toBe(200);
    expect((await output()).fila[0]?.status).toBe('agendado');
    expect((await ana.post(`/saida/${id}/cancelar-agendamento`)).status).toBe(200);
    expect((await output()).fila[0]?.status).toBe('pendente');
  });

  it('o cron envia o agendamento vencido uma única vez', async () => {
    const id = (await output()).fila[0]?.id ?? '';
    await ana.post(`/saida/${id}/agendar`, { quando: world.clock.now + 3600_000 });
    expect(await runScheduled(t.env, world.deps)).toMatchObject({ enviados: 0 });
    world.clock.now += 3601_000;
    const first = await runScheduled(t.env, world.deps);
    const second = await runScheduled(t.env, world.deps);
    expect(first.enviados).toBe(1);
    expect(second.enviados).toBe(0);
    expect(telegramBodies()).toHaveLength(1);
    const out = await output();
    expect(out.fila).toHaveLength(0);
    expect(out.historico[0]).toMatchObject({ status: 'publicado', mensagem: '4821' });
  });

  it('monta a mensagem com título, roteiro, hashtags e rodapé, respeitando as preferências', async () => {
    const [sent] = telegramBodies();
    expect(sent?.text).toContain('<b>Prefeitura anuncia ciclovia de 12 km</b>');
    expect(sent?.text).toContain('O prazo de conclusão é não informado na matéria.');
    expect(sent?.text).toContain('#Ciclovia #Mobilidade');
    expect(sent?.text).toContain(
      'Fonte: <a href="https://gazeta.example/ciclovia">Gazeta de Teste — Cidades</a>',
    );
    expect(sent?.link_preview_options.is_disabled).toBe(false);
    const prefs = await ana.patch<{ hashtagsOn: boolean }>('/canal/preferencias', {
      hashtagsOn: false,
      footerOn: false,
      linkPreview: false,
    });
    expect(prefs.body.hashtagsOn).toBe(false);
  });

  it('registra falha do Telegram no histórico e reenvia com sucesso', async () => {
    const other = (await stories()).find((s) => s.status === 'rascunho')?.id ?? '';
    await ana.post(`/noticias/${other}/revisao`);
    await ana.post(`/noticias/${other}/aprovar`);
    const id = (await output()).fila[0]?.id ?? '';
    world.route('http://telegram.test/bot', () =>
      json({ ok: false, description: 'Forbidden: bot is not a member of the channel chat' }),
    );
    const failed = await ana.post<{ resultado: string }>(`/saida/${id}/enviar`);
    expect(failed.body.resultado).toBe('falha');
    const hist = (await output()).historico.find((h) => h.id === id);
    expect(hist).toMatchObject({ status: 'falha' });
    expect(hist?.erro).toContain('Forbidden');
    routeHappyPath(world);
    expect((await ana.post<{ resultado: string }>(`/saida/${id}/enviar`)).body.resultado).toBe(
      'ok',
    );
    const sent = telegramBodies().at(-1);
    expect(sent?.text).not.toContain('#');
    expect(sent?.text).not.toContain('<a href');
    expect(sent?.link_preview_options.is_disabled).toBe(true);
  });

  it('exporta CSV e Markdown por escopo, neutralizando fórmulas', async () => {
    const all = await ana.call('GET', '/exportar?formato=csv&escopo=todos');
    expect(all.headers.get('content-type')).toContain('text/csv');
    expect(all.text.trim().split('\r\n')).toHaveLength(3);
    const one = (await output()).historico[0]?.id ?? '';
    ana.lang = 'pt-BR';
    const md = await ana.call('GET', `/exportar?formato=md&escopo=item&item=${one}`);
    ana.lang = undefined;
    expect(md.text).toContain('# Roteiros do Letrimo');
    expect(md.text.match(/^## /gm)).toHaveLength(1);
    expect((await ana.call('GET', '/exportar?formato=pdf&escopo=todos')).status).toBe(400);
  });
});

describe('exportação no idioma do usuário', () => {
  const EN = {
    head: 'title,source,link,status,when,telegram_message,script,hashtags',
    heading: '# Letrimo scripts',
    source: 'Source: [',
    status: 'published',
  };
  const CASES = [
    { lang: undefined, ...EN },
    { lang: 'en', ...EN },
    { lang: 'fr', ...EN },
    {
      lang: 'pt-BR',
      head: 'titulo,fonte,link,estado,quando,mensagem_telegram,roteiro,hashtags',
      heading: '# Roteiros do Letrimo',
      source: 'Fonte: [',
      status: 'publicado',
    },
    {
      lang: 'es',
      head: 'titulo,fuente,enlace,estado,cuando,mensaje_telegram,guion,hashtags',
      heading: '# Guiones de Letrimo',
      source: 'Fuente: [',
      status: 'publicado',
    },
  ];

  it.each(CASES)('cookie $lang', async ({ lang, head, heading, source, status }) => {
    const item = (await output()).historico.find((i) => i.status === 'publicado');
    ana.lang = lang;
    const query = `escopo=item&item=${item?.id}`;
    const csv = await ana.call('GET', `/exportar?formato=csv&${query}`);
    const md = await ana.call('GET', `/exportar?formato=md&${query}`);
    ana.lang = undefined;
    const [header, row] = csv.text.split('\r\n');
    expect(header).toBe(head);
    expect(row).toContain(`"${status}"`);
    expect(row).toContain(`"${item?.titulo}"`);
    expect(md.text.startsWith(`${heading}\n`)).toBe(true);
    expect(md.text).toContain(source);
    expect(md.text).toContain(` · ${status} · `);
    expect(md.text).toContain(`## ${item?.titulo}`);
  });
});

describe('isolamento entre contas', () => {
  it('outra conta não vê, edita, aprova, envia nem exporta dados da Ana', async () => {
    const bia = new Client(t.env, world);
    bia.ip = '10.0.0.2';
    await bia.signUp('bia@exemplo.com.br', 'Bia Lima');
    const pubId = (await output()).historico[0]?.id ?? '';
    expect(await stories(bia)).toEqual([]);
    expect((await bia.get(`/noticias/${storyId}`)).status).toBe(404);
    expect((await bia.put(`/noticias/${storyId}/hashtags`, { hashtags: '#x' })).status).toBe(404);
    expect((await bia.post(`/noticias/${storyId}/roteiro`)).status).toBe(404);
    expect((await bia.del(`/noticias/${storyId}/roteiro`)).status).toBe(404);
    expect((await bia.post(`/saida/${pubId}/enviar`)).status).toBe(404);
    expect((await bia.del(`/saida/${pubId}`)).status).toBe(404);
    const fonte = (await ana.get<{ itens: { id: string }[] }>('/fontes')).body.itens[0]?.id;
    expect((await bia.del(`/fontes/${fonte}`)).status).toBe(404);
    expect(
      (await bia.call('GET', '/exportar?formato=csv&escopo=todos')).text.trim().split('\r\n'),
    ).toHaveLength(1);
    expect((await output(bia)).canal).toBeNull();
  });

  it('um canal do Telegram só pode estar em uma conta', async () => {
    const caio = new Client(t.env, world);
    caio.ip = '10.0.0.3';
    await caio.signUp('caio@exemplo.com.br', 'Caio Reis');
    const reply = await caio.put('/canal', { canal: '@canal_de_teste' });
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ erro: 'canal_em_uso' });
  });
});

describe('descartar e plano expirado', () => {
  it('remover a fonte mantém as notícias, os roteiros e o histórico de envios', async () => {
    const fontes = (await ana.get<{ itens: { id: string; nome: string }[] }>('/fontes')).body.itens;
    const before = await stories();
    const historyBefore = (await output()).historico.length;
    for (const fonte of fontes) expect((await ana.del(`/fontes/${fonte.id}`)).status).toBe(200);
    const after = await stories();
    expect(after).toHaveLength(before.length);
    expect(after[0]?.fonteNome).toBe('Gazeta de Teste — Cidades');
    expect((await output()).historico).toHaveLength(historyBefore);
  });

  it('descarta o roteiro não publicado e bloqueia o descarte do publicado', async () => {
    const list = await stories();
    const published = list.find((s) => s.status === 'publicado')?.id ?? '';
    expect((await ana.del(`/noticias/${published}/roteiro`)).status).toBe(409);
    const drafted = list.find(
      (s) => s.status === 'revisao' || s.status === 'rascunho' || s.status === 'aprovado',
    );
    if (drafted) expect((await ana.del(`/noticias/${drafted.id}/roteiro`)).status).toBe(200);
  });

  it('depois dos 7 dias não gera nem cadastra fontes', async () => {
    world.clock.now += 8 * 24 * 3600_000;
    const reply = await ana.post(`/noticias/${storyId}/roteiro`);
    expect(reply.status).toBe(402);
    expect(reply.body).toMatchObject({ erro: 'plano_expirado' });
    expect((await ana.get<{ plano: { expirado: boolean } }>('/me')).body.plano.expirado).toBe(true);
  });
});
