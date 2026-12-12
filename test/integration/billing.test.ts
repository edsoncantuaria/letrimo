import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hmacSha256Hex } from '../../src/lib/server/lib/crypto';
import { Client } from '../helpers/client';
import { createTestDb, TEST_ENV, type TestDb } from '../helpers/db';
import { createWorld, json, type World } from '../helpers/fakes';

let t: TestDb;
let world: World;
let ana: Client;
const mpPayments = new Map<string, { status: string; external_reference: string }>();

interface Receipt {
  numero: string;
  pagoCents: number;
  restoCents: number;
  totalCents: number;
  status: string;
  metodo: string | null;
  vence: number | null;
}

const preferences = () =>
  world.calls
    .filter((c) => c.url.endsWith('/checkout/preferences'))
    .map(
      (c) =>
        c.body as Record<string, unknown> & {
          items: { unit_price: number }[];
          external_reference: string;
          payment_methods: { installments: number };
        },
    );

/** Simula o provedor: marca o pagamento como aprovado e manda o aviso assinado, como o Mercado Pago faria. */
async function approve(reference: string, paymentId: string, signature = true) {
  mpPayments.set(paymentId, { status: 'approved', external_reference: reference });
  const ts = '1765454400';
  const requestId = `req-${paymentId}`;
  const v1 = await hmacSha256Hex(
    TEST_ENV.MERCADOPAGO_WEBHOOK_SECRET ?? '',
    `id:${paymentId};request-id:${requestId};ts:${ts};`,
  );
  return ana.call(
    'POST',
    '/webhooks/pagamento',
    { type: 'payment', data: { id: paymentId } },
    signature ? { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId } : {},
  );
}

beforeAll(async () => {
  t = await createTestDb();
  world = createWorld();
  world.route('http://mp.test/checkout/preferences', ({ body }) =>
    json({
      id: `pref-${(body as { external_reference: string }).external_reference}`,
      init_point: 'http://mp.test/pagar/abc',
    }),
  );
  world.route('http://mp.test/v1/payments/', ({ url }) => {
    const id = url.split('/').pop() ?? '';
    const found = mpPayments.get(id);
    return found
      ? json({ id, ...found, card: { last_four_digits: '1881' } })
      : new Response('x', { status: 404 });
  });
  ana = new Client(t.env, world);
  await ana.signUp('ana@exemplo.com.br');
});
afterAll(() => t.close());

describe('checkout', () => {
  it('valida plano, período e parcelas', async () => {
    expect(
      (await ana.post('/plano/pagar', { plano: 'ouro', meses: 12, modo: 'tudo' })).status,
    ).toBe(400);
    expect(
      (await ana.post('/plano/pagar', { plano: 'redacao', meses: 5, modo: 'tudo' })).status,
    ).toBe(400);
    expect(
      (
        await ana.post('/plano/pagar', {
          plano: 'redacao',
          meses: 12,
          modo: 'parcelas',
          parcelas: 13,
        })
      ).status,
    ).toBe(400);
    expect(
      (await ana.post('/plano/pagar', { plano: 'redacao', meses: 12, modo: 'parcelas' })).status,
    ).toBe(400);
  });

  it('parcelado: cobra o total uma vez e limita o parcelamento no provedor', async () => {
    const reply = await ana.post<{ url: string; numero: string }>('/plano/pagar', {
      plano: 'redacao',
      meses: 12,
      modo: 'parcelas',
      parcelas: 6,
    });
    expect(reply.status).toBe(201);
    expect(reply.body.url).toBe('http://mp.test/pagar/abc');
    const sent = preferences().at(-1);
    expect(sent?.items[0]?.unit_price).toBe(1490);
    expect(sent?.payment_methods.installments).toBe(6);
  });

  it('não ativa o plano nem lista recibo antes da confirmação do provedor', async () => {
    expect((await ana.get<{ plano: { emTeste: boolean } }>('/me')).body.plano.emTeste).toBe(true);
    expect((await ana.get<{ itens: unknown[] }>('/recibos')).body.itens).toHaveLength(0);
  });
});

describe('webhook', () => {
  it('rejeita aviso sem assinatura ou com assinatura errada', async () => {
    const reference = preferences().at(-1)?.external_reference ?? '';
    expect((await approve(reference, 'pg-1', false)).status).toBe(401);
    const forged = await ana.call(
      'POST',
      '/webhooks/pagamento',
      { type: 'payment', data: { id: 'pg-1' } },
      { 'x-signature': 'ts=1,v1=deadbeef', 'x-request-id': 'r' },
    );
    expect(forged.status).toBe(401);
    expect((await ana.get<{ itens: unknown[] }>('/recibos')).body.itens).toHaveLength(0);
  });

  it('aprova uma vez só: ativa o plano, emite o recibo e manda cópia por e-mail', async () => {
    const reference = preferences().at(-1)?.external_reference ?? '';
    expect((await approve(reference, 'pg-2')).body).toMatchObject({ resultado: 'ok' });
    expect((await approve(reference, 'pg-2')).body).toMatchObject({ resultado: 'ignorado' });
    const me = (await ana.get<{ plano: { id: string; emTeste: boolean; ativoAte: number } }>('/me'))
      .body;
    expect(me.plano).toMatchObject({ id: 'redacao', emTeste: false });
    expect(new Date(me.plano.ativoAte).toISOString().slice(0, 10)).toBe('2027-12-11');
    const receipts = (await ana.get<{ itens: Receipt[] }>('/recibos')).body.itens;
    expect(receipts).toHaveLength(1);
    expect(receipts[0]).toMatchObject({
      pagoCents: 149000,
      restoCents: 0,
      status: 'pago',
      metodo: 'Cartão final 1881',
    });
    expect(receipts[0]?.numero).toMatch(/^2026-\d{6}$/);
    expect(world.mails.at(-1)?.subject).toContain(receipts[0]?.numero ?? 'x');
  });
});

describe('metade agora, o resto depois', () => {
  let numero = '';

  it('cobra metade, mantém o saldo em aberto com vencimento em 30 dias e prorroga o plano', async () => {
    const reply = await ana.post<{ numero: string }>('/plano/pagar', {
      plano: 'solo',
      meses: 3,
      modo: 'metade',
    });
    numero = reply.body.numero;
    const sent = preferences().at(-1);
    expect(sent?.items[0]?.unit_price).toBe(73.5);
    expect(sent?.payment_methods.installments).toBe(1);
    await approve(sent?.external_reference ?? '', 'pg-3');
    const receipt = (await ana.get<Receipt>(`/recibos/${numero}`)).body;
    expect(receipt).toMatchObject({ pagoCents: 7350, restoCents: 7350, status: 'parcial' });
    expect(receipt.vence).toBe(world.clock.now + 30 * 24 * 3600_000);
  });

  it('paga o saldo em um segundo checkout e fecha o recibo', async () => {
    const reply = await ana.post<{ url: string }>(`/plano/saldo/${numero}`);
    expect(reply.status).toBe(200);
    const sent = preferences().at(-1);
    expect(sent?.items[0]?.unit_price).toBe(73.5);
    await approve(sent?.external_reference ?? '', 'pg-4');
    expect((await ana.get<Receipt>(`/recibos/${numero}`)).body).toMatchObject({
      pagoCents: 14700,
      restoCents: 0,
      status: 'pago',
    });
    expect((await ana.post(`/plano/saldo/${numero}`)).status).toBe(409);
  });

  it('outra conta não vê nem paga o recibo', async () => {
    const bia = new Client(t.env, world);
    bia.ip = '8.8.8.8';
    await bia.signUp('bia@exemplo.com.br', 'Bia Lima');
    expect((await bia.get(`/recibos/${numero}`)).status).toBe(404);
    expect((await bia.post(`/plano/saldo/${numero}`)).status).toBe(404);
    expect((await bia.get<{ itens: unknown[] }>('/recibos')).body.itens).toHaveLength(0);
  });

  it('falha de forma visível quando o provedor está fora do ar e não deixa pedido pendente', async () => {
    world.route('http://mp.test/checkout/preferences', () => new Response('x', { status: 500 }));
    const reply = await ana.post('/plano/pagar', { plano: 'agencia', meses: 3, modo: 'tudo' });
    expect(reply.status).toBe(502);
    expect(reply.body).toMatchObject({ erro: 'pagamento_indisponivel' });
  });
});
