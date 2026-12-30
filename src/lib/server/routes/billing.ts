import { type Context, Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { LANG_COOKIE, asLocale } from '../../i18n';
import { checkoutInput } from '../../shared/validators';
import { getDb } from '../db/client';
import type { AppBindings } from '../env';
import { readBody } from '../http/body';
import { fail, failFrom } from '../http/respond';
import {
  getReceipt,
  listReceipts,
  payBalance,
  settlePayment,
  startCheckout,
} from '../services/billing';
import { verifyWebhook } from '../providers/mercadopago';

export const billingRoutes = new Hono<AppBindings>();

const localeOf = (c: Context) => asLocale(getCookie(c, LANG_COOKIE));

billingRoutes.get('/recibos', async (c) =>
  c.json({ itens: await listReceipts(getDb(c.env.DB), c.var.user.workspaceId) }),
);

billingRoutes.get('/recibos/:numero', async (c) => {
  const receipt = await getReceipt(getDb(c.env.DB), c.var.user.workspaceId, c.req.param('numero'));
  return receipt ? c.json(receipt) : fail(c, 'nao_encontrada');
});

billingRoutes.post('/plano/pagar', async (c) => {
  const body = await readBody(c, checkoutInput);
  if ('response' in body) return body.response;
  try {
    const result = await startCheckout(
      getDb(c.env.DB),
      c.env,
      c.var.deps,
      c.var.user,
      body.data,
      localeOf(c),
    );
    return typeof result === 'string' ? fail(c, result) : c.json(result, 201);
  } catch (error) {
    return failFrom(c, error);
  }
});

billingRoutes.post('/plano/saldo/:numero', async (c) => {
  try {
    const result = await payBalance(
      getDb(c.env.DB),
      c.env,
      c.var.deps,
      c.var.user,
      c.req.param('numero'),
      localeOf(c),
    );
    return typeof result === 'string' ? fail(c, result) : c.json(result);
  } catch (error) {
    return failFrom(c, error);
  }
});

/** Aviso do provedor: sem sessão, mas só vale com assinatura correta; o pagamento é reconferido na API. */
export const webhookRoutes = new Hono<AppBindings>();

webhookRoutes.post('/pagamento', async (c) => {
  const payload = (await c.req.json().catch(() => null)) as {
    data?: { id?: string | number };
    type?: string;
  } | null;
  const dataId = payload?.data?.id !== undefined ? String(payload.data.id) : '';
  const signed = await verifyWebhook(
    c.env,
    { signature: c.req.header('x-signature'), requestId: c.req.header('x-request-id') },
    dataId,
  );
  if (!signed || !dataId) return c.json({ erro: 'assinatura_invalida' }, 401);
  if (payload?.type && payload.type !== 'payment') return c.json({ ok: true });
  try {
    return c.json({ resultado: await settlePayment(getDb(c.env.DB), c.env, c.var.deps, dataId) });
  } catch (error) {
    return failFrom(c, error);
  }
});
