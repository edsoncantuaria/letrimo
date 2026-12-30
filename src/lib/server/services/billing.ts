import { and, count, desc, eq, gt, like } from 'drizzle-orm';
import { type Locale, asLocale, translate } from '../../i18n';
import { BALANCE_DAYS, type PlanInfo, dueNowCents, planById, totalCents } from '../../shared/plans';
import type { CheckoutInput } from '../../shared/validators';
import type { AppDb } from '../db/client';
import { orders, payments, workspaces } from '../db/schema';
import type { Deps } from '../deps';
import type { Env, SessionUser } from '../env';
import { hit } from '../http/rate-limit';
import { newId } from '../lib/crypto';
import { DAY, HOUR } from '../lib/time';
import { PaymentError, createCheckout, fetchPayment } from '../providers/mercadopago';
import { getWorkspace } from './entitlement';
import { receiptMail } from './receipt-mail';

type OrderRow = typeof orders.$inferSelect;
type PaymentRow = typeof payments.$inferSelect;

const CHECKOUT_LIMIT = { max: 10, windowMs: HOUR };

export interface ReceiptDto {
  numero: string;
  criadoEm: number;
  plano: string;
  planoId: string;
  meses: number;
  modo: OrderRow['mode'];
  parcelas: number;
  totalCents: number;
  pagoCents: number;
  restoCents: number;
  vence: number | null;
  metodo: string | null;
  status: OrderRow['status'];
}

async function methodOf(db: AppDb, orderId: string): Promise<string | null> {
  const paid = await db
    .select()
    .from(payments)
    .where(and(eq(payments.orderId, orderId), eq(payments.status, 'aprovado')))
    .orderBy(desc(payments.paidAt))
    .get();
  return paid?.method ?? null;
}

export async function toReceipt(db: AppDb, order: OrderRow): Promise<ReceiptDto> {
  const plan = planById(order.plan);
  const open = order.mode === 'metade' ? order.totalCents - order.paidCents : 0;
  return {
    numero: order.number,
    criadoEm: order.createdAt,
    plano: plan?.name ?? order.plan,
    planoId: order.plan,
    meses: order.months,
    modo: order.mode,
    parcelas: order.installments,
    totalCents: order.totalCents,
    pagoCents: order.paidCents,
    restoCents: open,
    vence: open > 0 ? order.balanceDueAt : null,
    metodo: await methodOf(db, order.id),
    status: order.status,
  };
}

async function nextNumber(db: AppDb, now: number): Promise<string> {
  const year = new Date(now).getUTCFullYear();
  const total =
    (
      await db
        .select({ n: count() })
        .from(orders)
        .where(like(orders.number, `${year}-%`))
        .get()
    )?.n ?? 0;
  return `${year}-${String(total + 1).padStart(6, '0')}`;
}

async function openCheckout(
  db: AppDb,
  env: Env,
  deps: Deps,
  user: SessionUser,
  order: OrderRow,
  plan: PlanInfo,
  kind: PaymentRow['kind'],
  amountCents: number,
  locale: Locale,
): Promise<{ url: string }> {
  const id = newId();
  const tag =
    kind === 'saldo'
      ? ` (${translate(locale, 'checkout.balanceTag')})`
      : kind === 'entrada'
        ? ` (${translate(locale, 'checkout.entryTag')})`
        : '';
  const checkout = await createCheckout(deps.fetch, env, {
    title: `Letrimo ${translate(locale, `plan.${plan.id}`)} · ${translate(locale, 'billing.months', { n: order.months })}${tag}`,
    amountCents,
    maxInstallments: order.mode === 'parcelas' ? order.installments : 1,
    reference: id,
    backUrl: `${env.APP_URL}/recibo/${order.number}?novo=1`,
    notificationUrl: `${env.APP_URL}/api/webhooks/pagamento`,
    payerEmail: user.email,
  });
  await db.insert(payments).values({
    id,
    orderId: order.id,
    kind,
    amountCents,
    installments: kind === 'saldo' ? 1 : order.installments,
    checkoutRef: checkout.id,
    createdAt: deps.now(),
  });
  return { url: checkout.url };
}

export async function startCheckout(
  db: AppDb,
  env: Env,
  deps: Deps,
  user: SessionUser,
  input: CheckoutInput,
  locale: Locale,
): Promise<{ url: string; numero: string } | 'muitas_tentativas'> {
  const now = deps.now();
  if (!(await hit(db, `checkout:${user.workspaceId}`, CHECKOUT_LIMIT, now)))
    return 'muitas_tentativas';
  const plan = planById(input.plano);
  if (!plan) throw new PaymentError('pagamento_indisponivel', 'Plano inexistente.');
  const total = totalCents(plan, input.meses);
  const order: OrderRow = {
    id: newId(),
    number: await nextNumber(db, now),
    workspaceId: user.workspaceId,
    plan: plan.id,
    months: input.meses,
    mode: input.modo,
    installments: input.modo === 'parcelas' ? (input.parcelas ?? 2) : 1,
    totalCents: total,
    paidCents: 0,
    status: 'pendente',
    balanceDueAt: null,
    activatedAt: null,
    createdAt: now,
    locale,
  };
  const kind = input.modo === 'metade' ? 'entrada' : 'total';
  const checkout = await openCheckoutAfterInsert(
    db,
    env,
    deps,
    user,
    order,
    plan,
    kind,
    dueNowCents(total, input.modo),
    locale,
  );
  return { url: checkout.url, numero: order.number };
}

async function openCheckoutAfterInsert(
  db: AppDb,
  env: Env,
  deps: Deps,
  user: SessionUser,
  order: OrderRow,
  plan: PlanInfo,
  kind: PaymentRow['kind'],
  amount: number,
  locale: Locale,
): Promise<{ url: string }> {
  await db.insert(orders).values(order);
  try {
    return await openCheckout(db, env, deps, user, order, plan, kind, amount, locale);
  } catch (error) {
    await db.delete(orders).where(eq(orders.id, order.id));
    throw error;
  }
}

export async function payBalance(
  db: AppDb,
  env: Env,
  deps: Deps,
  user: SessionUser,
  number: string,
  locale: Locale,
): Promise<{ url: string } | 'nao_encontrada' | 'sem_saldo'> {
  const order = await db
    .select()
    .from(orders)
    .where(and(eq(orders.number, number), eq(orders.workspaceId, user.workspaceId)))
    .get();
  if (!order) return 'nao_encontrada';
  const plan = planById(order.plan);
  if (
    !plan ||
    order.mode !== 'metade' ||
    order.paidCents >= order.totalCents ||
    order.paidCents === 0
  )
    return 'sem_saldo';
  return openCheckout(
    db,
    env,
    deps,
    user,
    order,
    plan,
    'saldo',
    order.totalCents - order.paidCents,
    locale,
  );
}

const addMonths = (from: number, months: number): number => {
  const date = new Date(from);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.getTime();
};

async function activate(db: AppDb, order: OrderRow, now: number): Promise<void> {
  const workspace = await getWorkspace(db, order.workspaceId);
  const extend = workspace.plan !== 'teste' && workspace.accessUntil > now;
  await db
    .update(workspaces)
    .set({
      plan: order.plan,
      accessUntil: addMonths(extend ? workspace.accessUntil : now, order.months),
    })
    .where(eq(workspaces.id, order.workspaceId));
  await db.update(orders).set({ activatedAt: now }).where(eq(orders.id, order.id));
}

/** Processa um aviso do provedor: confirma o pagamento direto na API e aplica o efeito uma única vez. */
export async function settlePayment(
  db: AppDb,
  env: Env,
  deps: Deps,
  providerPaymentId: string,
): Promise<'ok' | 'ignorado'> {
  const now = deps.now();
  const remote = await fetchPayment(deps.fetch, env, providerPaymentId);
  const payment = await db.select().from(payments).where(eq(payments.id, remote.reference)).get();
  if (!payment || !remote.approved || payment.status === 'aprovado') return 'ignorado';
  await db
    .update(payments)
    .set({ status: 'aprovado', providerPaymentId: remote.id, method: remote.method, paidAt: now })
    .where(eq(payments.id, payment.id));
  const order = await db.select().from(orders).where(eq(orders.id, payment.orderId)).get();
  if (!order) return 'ignorado';
  const paid = order.paidCents + payment.amountCents;
  const done = paid >= order.totalCents;
  const next = {
    paidCents: paid,
    status: done ? ('pago' as const) : ('parcial' as const),
    balanceDueAt: done ? null : (order.balanceDueAt ?? now + BALANCE_DAYS * DAY),
  };
  await db.update(orders).set(next).where(eq(orders.id, order.id));
  if (!order.activatedAt) await activate(db, order, now);
  await sendReceipt(db, env, deps, { ...order, ...next }, remote.method);
  return 'ok';
}

async function sendReceipt(
  db: AppDb,
  env: Env,
  deps: Deps,
  order: OrderRow,
  method: string | null,
): Promise<void> {
  const owner = await db.query.users.findFirst({
    where: (u, { eq: same }) => same(u.workspaceId, order.workspaceId),
  });
  if (!owner) return;
  const receipt = { ...(await toReceipt(db, order)), metodo: method };
  await deps.mail(env, receiptMail(owner.email, receipt, env.APP_URL, asLocale(order.locale)));
}

export async function listReceipts(db: AppDb, workspaceId: string): Promise<ReceiptDto[]> {
  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.workspaceId, workspaceId), gt(orders.paidCents, 0)))
    .orderBy(desc(orders.createdAt));
  return Promise.all(rows.map((row) => toReceipt(db, row)));
}

export async function getReceipt(
  db: AppDb,
  workspaceId: string,
  number: string,
): Promise<ReceiptDto | null> {
  const row = await db
    .select()
    .from(orders)
    .where(and(eq(orders.number, number), eq(orders.workspaceId, workspaceId)))
    .get();
  return row ? toReceipt(db, row) : null;
}
