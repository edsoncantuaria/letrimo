import { and, eq, gt, inArray, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import type { forgotInput, loginInput, registerInput, resetInput } from '../../shared/validators';
import { type Locale, translate } from '../../i18n';
import { TRIAL_DAYS } from '../../shared/plans';
import type { AppDb } from '../db/client';
import {
  articles,
  channels,
  orders,
  passwordResets,
  payments,
  publications,
  scripts,
  sessions,
  sources,
  users,
  workspaces,
} from '../db/schema';
import type { Deps } from '../deps';
import type { Env, SessionUser } from '../env';
import { hashPassword, newId, randomToken, sha256Hex, verifyPassword } from '../lib/crypto';
import { DAY, HOUR, MINUTE } from '../lib/time';
import { hit, reset } from '../http/rate-limit';

export const SESSION_TTL = 14 * DAY;
export const RESET_TTL = 30 * MINUTE;
const LOGIN_LIMIT = { max: 5, windowMs: 15 * MINUTE };
const REGISTER_LIMIT = { max: 10, windowMs: HOUR };
const FORGOT_LIMIT = { max: 3, windowMs: HOUR };

export type RegisterInput = z.infer<typeof registerInput>;
export type LoginInput = z.infer<typeof loginInput>;
export type ForgotInput = z.infer<typeof forgotInput>;
export type ResetInput = z.infer<typeof resetInput>;

async function startSession(db: AppDb, userId: string, now: number): Promise<string> {
  const token = randomToken();
  await db.insert(sessions).values({
    tokenHash: await sha256Hex(token),
    userId,
    expiresAt: now + SESSION_TTL,
    createdAt: now,
  });
  return token;
}

export async function register(
  db: AppDb,
  input: RegisterInput,
  ip: string,
  now: number,
): Promise<{ token: string } | { error: 'email_em_uso' | 'muitas_tentativas' }> {
  if (!(await hit(db, `registro:${ip}`, REGISTER_LIMIT, now)))
    return { error: 'muitas_tentativas' };
  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .get();
  if (taken) return { error: 'email_em_uso' };
  const workspaceId = newId();
  const userId = newId();
  await db.insert(workspaces).values({
    id: workspaceId,
    name: input.nome,
    accessUntil: now + TRIAL_DAYS * DAY,
    createdAt: now,
  });
  await db.insert(users).values({
    id: userId,
    workspaceId,
    email: input.email,
    name: input.nome,
    passwordHash: await hashPassword(input.senha),
    createdAt: now,
  });
  return { token: await startSession(db, userId, now) };
}

export async function login(
  db: AppDb,
  input: LoginInput,
  ip: string,
  now: number,
): Promise<{ token: string } | { error: 'credenciais_invalidas' | 'muitas_tentativas' }> {
  const key = `login:${ip}:${input.email}`;
  if (!(await hit(db, key, LOGIN_LIMIT, now))) return { error: 'muitas_tentativas' };
  const user = await db.select().from(users).where(eq(users.email, input.email)).get();
  const valid = user ? await verifyPassword(input.senha, user.passwordHash) : false;
  if (!user || !valid) return { error: 'credenciais_invalidas' };
  await reset(db, key);
  return { token: await startSession(db, user.id, now) };
}

export async function logout(db: AppDb, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, await sha256Hex(token)));
}

/** Exclui a conta inteira: usuário, sessões e todos os dados da workspace, na ordem das chaves. */
export async function deleteAccount(db: AppDb, workspaceId: string): Promise<void> {
  const orderIds = db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.workspaceId, workspaceId));
  const userIds = db.select({ id: users.id }).from(users).where(eq(users.workspaceId, workspaceId));
  await db.batch([
    db.delete(payments).where(inArray(payments.orderId, orderIds)),
    db.delete(orders).where(eq(orders.workspaceId, workspaceId)),
    db.delete(publications).where(eq(publications.workspaceId, workspaceId)),
    db.delete(scripts).where(eq(scripts.workspaceId, workspaceId)),
    db.delete(articles).where(eq(articles.workspaceId, workspaceId)),
    db.delete(sources).where(eq(sources.workspaceId, workspaceId)),
    db.delete(channels).where(eq(channels.workspaceId, workspaceId)),
    db.delete(sessions).where(inArray(sessions.userId, userIds)),
    db.delete(passwordResets).where(inArray(passwordResets.userId, userIds)),
    db.delete(users).where(eq(users.workspaceId, workspaceId)),
    db.delete(workspaces).where(eq(workspaces.id, workspaceId)),
  ]);
}

export async function sessionUser(
  db: AppDb,
  token: string,
  now: number,
): Promise<SessionUser | null> {
  const row = await db
    .select({
      userId: users.id,
      workspaceId: users.workspaceId,
      name: users.name,
      email: users.email,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, await sha256Hex(token)), gt(sessions.expiresAt, now)))
    .get();
  return row ?? null;
}

/** Cria o token de uso único e envia o link por SMTP. `false` quando o e-mail não saiu. */
export async function requestReset(
  db: AppDb,
  env: Env,
  deps: Deps,
  input: ForgotInput,
  ip: string,
  locale: Locale,
): Promise<'ok' | 'email_indisponivel' | 'muitas_tentativas'> {
  const now = deps.now();
  if (!(await hit(db, `esqueci:${ip}`, FORGOT_LIMIT, now))) return 'muitas_tentativas';
  const user = await db.select().from(users).where(eq(users.email, input.email)).get();
  if (!user) return 'ok';
  const token = randomToken();
  await db.insert(passwordResets).values({
    tokenHash: await sha256Hex(token),
    userId: user.id,
    expiresAt: now + RESET_TTL,
  });
  const link = `${env.APP_URL}/nova-senha?token=${token}`;
  const sent = await deps.mail(env, {
    to: user.email,
    subject: translate(locale, 'mail.resetSubject'),
    text: `${translate(locale, 'mail.resetText')}\n\n${link}\n\n${translate(locale, 'mail.resetIgnore')}`,
  });
  return sent ? 'ok' : 'email_indisponivel';
}

export async function resetPassword(
  db: AppDb,
  input: ResetInput,
  now: number,
): Promise<'ok' | 'token_invalido'> {
  const hash = await sha256Hex(input.token);
  const row = await db
    .select()
    .from(passwordResets)
    .where(
      and(
        eq(passwordResets.tokenHash, hash),
        isNull(passwordResets.usedAt),
        gt(passwordResets.expiresAt, now),
      ),
    )
    .get();
  if (!row) return 'token_invalido';
  await db.update(passwordResets).set({ usedAt: now }).where(eq(passwordResets.tokenHash, hash));
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(input.senha) })
    .where(eq(users.id, row.userId));
  await db.delete(sessions).where(eq(sessions.userId, row.userId));
  return 'ok';
}
