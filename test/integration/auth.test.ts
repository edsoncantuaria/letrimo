import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '../helpers/client';
import { createTestDb, type TestDb } from '../helpers/db';
import { createWorld, type World } from '../helpers/fakes';

let t: TestDb;
let world: World;
const client = () => new Client(t.env, world);

beforeAll(async () => {
  t = await createTestDb();
  world = createWorld();
});
afterAll(() => t.close());

describe('cadastro e entrada', () => {
  it('cria a conta, abre a sessão e responde /me com o teste de 7 dias', async () => {
    const c = client();
    const created = await c.signUp('ana@exemplo.com.br');
    expect(created.status).toBe(201);
    const me = await c.get<{
      plano: { emTeste: boolean; ativoAte: number };
      usuario: { email: string };
    }>('/me');
    expect(me.status).toBe(200);
    expect(me.body.usuario.email).toBe('ana@exemplo.com.br');
    expect(me.body.plano.emTeste).toBe(true);
    expect(me.body.plano.ativoAte - world.clock.now).toBe(7 * 24 * 3600_000);
  });

  it('recusa e-mail repetido, senha curta e termos não aceitos', async () => {
    const c = client();
    c.ip = '2.2.2.2';
    expect((await c.signUp('ana@exemplo.com.br')).status).toBe(409);
    const curta = await c.post('/auth/registrar', {
      nome: 'Bia',
      email: 'bia@exemplo.com.br',
      senha: 'curta',
      termos: true,
    });
    expect(curta.status).toBe(400);
    expect(curta.body).toMatchObject({
      erro: 'dados_invalidos',
      campos: { senha: expect.stringContaining('10') },
    });
    const semTermos = await c.post('/auth/registrar', {
      nome: 'Bia',
      email: 'bia@exemplo.com.br',
      senha: 'senha-de-teste-123',
      termos: false,
    });
    expect(semTermos.status).toBe(400);
  });

  it('entra com a senha certa e recusa a errada com a mesma resposta para e-mail inexistente', async () => {
    const ok = client();
    ok.ip = '3.3.3.3';
    expect(
      (await ok.post('/auth/entrar', { email: 'ana@exemplo.com.br', senha: 'senha-de-teste-123' }))
        .status,
    ).toBe(200);
    const wrong = await ok.post('/auth/entrar', {
      email: 'ana@exemplo.com.br',
      senha: 'errada-errada',
    });
    const ghost = await ok.post('/auth/entrar', {
      email: 'ninguem@exemplo.com.br',
      senha: 'errada-errada',
    });
    expect(wrong.status).toBe(401);
    expect(ghost.body).toEqual(wrong.body);
  });

  it('bloqueia depois de 5 tentativas erradas e libera passada a janela', async () => {
    const c = client();
    c.ip = '4.4.4.4';
    for (let i = 0; i < 5; i += 1)
      await c.post('/auth/entrar', { email: 'ana@exemplo.com.br', senha: 'errada-errada' });
    const blocked = await c.post('/auth/entrar', {
      email: 'ana@exemplo.com.br',
      senha: 'senha-de-teste-123',
    });
    expect(blocked.status).toBe(429);
    world.clock.now += 16 * 60_000;
    expect(
      (await c.post('/auth/entrar', { email: 'ana@exemplo.com.br', senha: 'senha-de-teste-123' }))
        .status,
    ).toBe(200);
  });

  it('exige sessão nas rotas privadas e encerra a sessão ao sair', async () => {
    const c = client();
    expect((await c.get('/me')).status).toBe(401);
    await c.post('/auth/entrar', { email: 'ana@exemplo.com.br', senha: 'senha-de-teste-123' });
    expect((await c.get('/me')).status).toBe(200);
    await c.post('/auth/sair');
    const again = new Client(t.env, world);
    expect((await again.get('/me')).status).toBe(401);
  });

  it('recusa mutação vinda de outra origem', async () => {
    const c = client();
    const reply = await c.call(
      'POST',
      '/auth/entrar',
      { email: 'a@b.com', senha: 'x' },
      { origin: 'https://malicioso.example' },
    );
    expect(reply.status).toBe(403);
  });
});

describe('exclusão de conta', () => {
  it('exclui a conta com os dados, invalida a sessão e libera o e-mail', async () => {
    const c = client();
    c.ip = '8.8.8.8';
    const email = 'carla@exemplo.com.br';
    expect((await c.signUp(email)).status).toBe(201);
    expect(
      (
        await c.post('/fontes', {
          nome: 'Fonte da Carla',
          url: 'http://127.0.0.1:9/feed.xml',
          cadaMinutos: 60,
        })
      ).status,
    ).toBe(201);
    expect((await c.del('/conta')).status).toBe(200);
    expect((await c.get('/me')).status).toBe(401);

    // A sessão sumiu e a entrada com o mesmo e-mail falha.
    const voltou = client();
    voltou.ip = '8.8.8.9';
    expect((await voltou.post('/auth/entrar', { email, senha: 'senha-de-teste-123' })).status).toBe(
      401,
    );

    // O e-mail volta a estar livre para um cadastro novo.
    const deNovo = client();
    deNovo.ip = '8.8.8.10';
    expect((await deNovo.signUp(email)).status).toBe(201);
    expect((await deNovo.get('/fontes')).body.itens).toEqual([]);
  });
});

describe('recuperação de senha', () => {
  const reset = async (): Promise<string> => {
    const c = client();
    c.ip = `9.9.${world.mails.length}.1`;
    const sent = await c.post('/auth/esqueci', { email: 'ana@exemplo.com.br' });
    expect(sent.status).toBe(200);
    const link = world.mails.at(-1)?.text.match(/token=([a-f0-9]+)/)?.[1];
    expect(link).toBeTruthy();
    return link ?? '';
  };

  it('envia o link por e-mail, nunca o devolve ao navegador, e ele só vale uma vez', async () => {
    const token = await reset();
    const c = client();
    c.ip = '5.5.5.5';
    const reply = await c.post('/auth/esqueci', { email: 'ana@exemplo.com.br' });
    expect(reply.text).not.toContain('token');
    expect((await c.post('/auth/redefinir', { token, senha: 'senha-nova-muito-boa' })).status).toBe(
      200,
    );
    expect((await c.post('/auth/redefinir', { token, senha: 'outra-senha-boa-123' })).status).toBe(
      400,
    );
    expect(
      (await c.post('/auth/entrar', { email: 'ana@exemplo.com.br', senha: 'senha-nova-muito-boa' }))
        .status,
    ).toBe(200);
  });

  it('expira em 30 minutos', async () => {
    const token = await reset();
    world.clock.now += 31 * 60_000;
    const c = client();
    expect((await c.post('/auth/redefinir', { token, senha: 'senha-nova-muito-boa' })).status).toBe(
      400,
    );
  });

  it('mostra falha visível quando o e-mail não sai e não envia nada para conta inexistente', async () => {
    const c = client();
    c.ip = '6.6.6.6';
    const before = world.mails.length;
    expect((await c.post('/auth/esqueci', { email: 'ninguem@exemplo.com.br' })).status).toBe(200);
    expect(world.mails.length).toBe(before);
    world.mailOk.value = false;
    c.ip = '6.6.6.7';
    const failed = await c.post('/auth/esqueci', { email: 'ana@exemplo.com.br' });
    world.mailOk.value = true;
    expect(failed.status).toBe(503);
    expect(failed.body).toMatchObject({ erro: 'email_indisponivel' });
  });

  it('limita pedidos por IP', async () => {
    const c = client();
    c.ip = '7.7.7.7';
    for (let i = 0; i < 3; i += 1) await c.post('/auth/esqueci', { email: 'ana@exemplo.com.br' });
    expect((await c.post('/auth/esqueci', { email: 'ana@exemplo.com.br' })).status).toBe(429);
  });
});
