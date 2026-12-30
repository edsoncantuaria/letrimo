import { hmacSha256Hex, timingSafeEqual } from '../lib/crypto';
import type { Env } from '../env';

const DEFAULT_BASE = 'https://api.mercadopago.com';

export class PaymentError extends Error {
  constructor(
    readonly code: 'pagamento_nao_configurado' | 'pagamento_indisponivel',
    message: string,
  ) {
    super(message);
  }
}

export interface CheckoutRequest {
  title: string;
  amountCents: number;
  maxInstallments: number;
  /** Id do pagamento do Letrimo; volta no webhook para casar a cobrança. */
  reference: string;
  backUrl: string;
  notificationUrl: string;
  payerEmail: string;
}

export interface Checkout {
  id: string;
  url: string;
}

export interface ProviderPayment {
  id: string;
  reference: string;
  approved: boolean;
  method: string | null;
}

const base = (env: Env): string => env.MERCADOPAGO_API_BASE ?? DEFAULT_BASE;

const LOCAL_HOSTS = ['127.0.0.1', 'localhost'];

/** Checkout de teste (token TEST- ou stub local). Só este booleano vai ao navegador. */
export function isTestPayment(env: Env): boolean {
  const token = env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) return false;
  if (token.startsWith('TEST-')) return true;
  return URL.canParse(base(env)) && LOCAL_HOSTS.includes(new URL(base(env)).hostname);
}

async function request<T>(
  fetchFn: typeof fetch,
  env: Env,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!env.MERCADOPAGO_ACCESS_TOKEN)
    throw new PaymentError(
      'pagamento_nao_configurado',
      'O provedor de pagamento não está configurado (MERCADOPAGO_ACCESS_TOKEN).',
    );
  let response: Response;
  try {
    response = await fetchFn(`${base(env)}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${env.MERCADOPAGO_ACCESS_TOKEN}`,
        'content-type': 'application/json',
        ...init.headers,
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PaymentError(
      'pagamento_indisponivel',
      'Não foi possível falar com o provedor de pagamento.',
    );
  }
  if (!response.ok)
    throw new PaymentError(
      'pagamento_indisponivel',
      `O provedor de pagamento respondeu ${response.status}.`,
    );
  return (await response.json()) as T;
}

/** Cria o checkout hospedado: o cartão é digitado na página do provedor, nunca no Letrimo. */
export async function createCheckout(
  fetchFn: typeof fetch,
  env: Env,
  req: CheckoutRequest,
): Promise<Checkout> {
  const reply = await request<{ id: string; init_point: string }>(
    fetchFn,
    env,
    '/checkout/preferences',
    {
      method: 'POST',
      body: JSON.stringify({
        items: [
          { title: req.title, quantity: 1, currency_id: 'BRL', unit_price: req.amountCents / 100 },
        ],
        payer: { email: req.payerEmail },
        external_reference: req.reference,
        notification_url: req.notificationUrl,
        back_urls: { success: req.backUrl, pending: req.backUrl, failure: req.backUrl },
        auto_return: 'approved',
        payment_methods: {
          installments: req.maxInstallments,
          default_installments: req.maxInstallments,
        },
      }),
    },
  );
  return { id: reply.id, url: reply.init_point };
}

export async function fetchPayment(
  fetchFn: typeof fetch,
  env: Env,
  paymentId: string,
): Promise<ProviderPayment> {
  const reply = await request<{
    id: number | string;
    status: string;
    external_reference?: string;
    payment_method_id?: string;
    card?: { last_four_digits?: string };
  }>(fetchFn, env, `/v1/payments/${encodeURIComponent(paymentId)}`);
  const last4 = reply.card?.last_four_digits;
  return {
    id: String(reply.id),
    reference: reply.external_reference ?? '',
    approved: reply.status === 'approved',
    method: last4 ? `Cartão final ${last4}` : (reply.payment_method_id ?? null),
  };
}

export interface WebhookHeaders {
  signature: string | undefined;
  requestId: string | undefined;
}

/** Valida `x-signature` (ts=…,v1=…) do Mercado Pago: HMAC-SHA256 de `id:<data.id>;request-id:<id>;ts:<ts>;`. */
export async function verifyWebhook(
  env: Env,
  headers: WebhookHeaders,
  dataId: string,
): Promise<boolean> {
  if (!env.MERCADOPAGO_WEBHOOK_SECRET || !headers.signature) return false;
  const parts = Object.fromEntries(
    headers.signature.split(',').map((p) => p.trim().split('=') as [string, string]),
  );
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${headers.requestId ?? ''};ts:${parts.ts};`;
  return timingSafeEqual(await hmacSha256Hex(env.MERCADOPAGO_WEBHOOK_SECRET, manifest), parts.v1);
}
