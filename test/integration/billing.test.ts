import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hmacSha256Hex } from '../../src/lib/server/lib/crypto';
import type { ReceiptDto } from '../../src/lib/server/services/billing';
import { receiptMail } from '../../src/lib/server/services/receipt-mail';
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

describe('recibo por e-mail no idioma do pedido', () => {
  beforeAll(() => {
    world.route('http://mp.test/checkout/preferences', () =>
      json({ id: 'pref-idioma', init_point: 'http://mp.test/pagar/abc' }),
    );
  });

  /** Cria o pedido com um cookie e confirma o pagamento; o aviso do provedor não define o idioma. */
  async function buy(email: string, ip: string, lang?: string, stored?: string) {
    const client = new Client(t.env, world);
    client.ip = ip;
    await client.signUp(email);
    client.lang = lang;
    const reply = await client.post<{ numero: string }>('/plano/pagar', {
      plano: 'redacao',
      meses: 3,
      modo: 'metade',
    });
    if (stored !== undefined)
      await t.d1
        .prepare('UPDATE orders SET locale = ? WHERE number = ?')
        .bind(stored, reply.body.numero)
        .run();
    ana.lang = lang === 'es' ? 'pt-BR' : 'es';
    await approve(preferences().at(-1)?.external_reference ?? '', `pg-idioma-${ip}`);
    ana.lang = undefined;
    const mail = world.mails.at(-1);
    expect(mail?.to).toBe(email);
    return { numero: reply.body.numero, mail };
  }

  const due = (locale: string) =>
    new Date(world.clock.now + 30 * 24 * 3600_000).toLocaleDateString(locale);
  const money = (locale: string, value: number) =>
    value.toLocaleString(locale, { style: 'currency', currency: 'BRL' });

  const english = (numero: string) => ({
    subject: `Receipt ${numero} — Letrimo`,
    text: [
      `Receipt ${numero}`,
      'Newsroom plan, 3 months',
      'Payment method: Half now, the rest in 30 days',
      `Plan total: ${money('en-US', 447)}`,
      `Paid: ${money('en-US', 223.5)}`,
      `Balance of ${money('en-US', 223.5)} due on ${due('en-US')}`,
      '',
      `View the receipt: http://letrimo.test/recibo/${numero}`,
    ].join('\n'),
  });

  it('usa inglês sem cookie na criação do pedido', async () => {
    const { numero, mail } = await buy('en@exemplo.com', '10.1.0.1');
    expect(mail).toMatchObject(english(numero));
  });

  it('usa inglês quando o pedido não tem idioma guardado', async () => {
    const { numero, mail } = await buy('vazio@exemplo.com', '10.1.0.2', 'pt-BR', '');
    expect(mail).toMatchObject(english(numero));
  });

  it('escreve em português quando o pedido foi criado em pt-BR', async () => {
    const { numero, mail } = await buy('pt@exemplo.com', '10.1.0.3', 'pt-BR');
    expect(mail).toMatchObject({
      subject: `Recibo ${numero} — Letrimo`,
      text: [
        `Recibo ${numero}`,
        'Plano Redação, 3 meses',
        'Forma: Metade agora, o resto em 30 dias',
        `Total do plano: ${money('pt-BR', 447)}`,
        `Pago: ${money('pt-BR', 223.5)}`,
        `Saldo de ${money('pt-BR', 223.5)} com vencimento em ${due('pt-BR')}`,
        '',
        `Ver o recibo: http://letrimo.test/recibo/${numero}`,
      ].join('\n'),
    });
  });

  it('escreve em espanhol quando o pedido foi criado em es', async () => {
    const { numero, mail } = await buy('es@exemplo.com', '10.1.0.4', 'es');
    expect(mail).toMatchObject({
      subject: `Recibo ${numero} — Letrimo`,
      text: [
        `Recibo ${numero}`,
        'Plan Redacción, 3 meses',
        'Forma de pago: La mitad ahora, el resto en 30 días',
        `Total del plan: ${money('es-ES', 447)}`,
        `Pagado: ${money('es-ES', 223.5)}`,
        `Saldo de ${money('es-ES', 223.5)} con vencimiento el ${due('es-ES')}`,
        '',
        `Ver el recibo: http://letrimo.test/recibo/${numero}`,
      ].join('\n'),
    });
  });

  it.each([
    ['en', 'tudo', 'Payment method: Paid upfront'],
    ['pt-BR', 'tudo', 'Forma: Pagamento à vista'],
    ['es', 'tudo', 'Forma de pago: Pago al contado'],
    ['en', 'parcelas', 'Payment method: Card installments, 4x'],
    ['pt-BR', 'parcelas', 'Forma: Parcelado no cartão em 4x'],
    ['es', 'parcelas', 'Forma de pago: En cuotas con tarjeta, 4x'],
  ] as const)('traduz a forma de pagamento (%s, %s)', (locale, modo, line) => {
    const receipt: ReceiptDto = {
      numero: '2026-000001',
      criadoEm: 0,
      plano: 'Solo',
      planoId: 'solo',
      meses: 3,
      modo,
      parcelas: modo === 'parcelas' ? 4 : 1,
      totalCents: 14700,
      pagoCents: 14700,
      restoCents: 0,
      vence: null,
      metodo: null,
      status: 'pago',
    };
    const mail = receiptMail('a@exemplo.com', receipt, 'http://letrimo.test', locale);
    expect(mail.text.split('\n')).toContain(line);
  });
});
