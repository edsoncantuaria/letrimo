import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { LANG_COOKIE, asLocale } from '../../i18n';
import { forgotInput, loginInput, registerInput, resetInput } from '../../shared/validators';
import { SESSION_COOKIE } from '../auth/middleware';
import {
  SESSION_TTL,
  login,
  logout,
  register,
  requestReset,
  resetPassword,
  sessionUser,
} from '../auth/service';
import { getDb } from '../db/client';
import type { AppBindings } from '../env';
import { clientIp, readBody } from '../http/body';

export const authRoutes = new Hono<AppBindings>();

function startCookie(c: Parameters<typeof setCookie>[0], token: string): void {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL / 1000,
  });
}

authRoutes.post('/registrar', async (c) => {
  const body = await readBody(c, registerInput);
  if ('response' in body) return body.response;
  const result = await register(getDb(c.env.DB), body.data, clientIp(c), c.var.deps.now());
  if ('error' in result)
    return c.json({ erro: result.error }, result.error === 'email_em_uso' ? 409 : 429);
  startCookie(c, result.token);
  return c.json({ ok: true }, 201);
});

authRoutes.post('/entrar', async (c) => {
  const body = await readBody(c, loginInput);
  if ('response' in body) return body.response;
  const result = await login(getDb(c.env.DB), body.data, clientIp(c), c.var.deps.now());
  if ('error' in result)
    return c.json({ erro: result.error }, result.error === 'muitas_tentativas' ? 429 : 401);
  startCookie(c, result.token);
  return c.json({ ok: true });
});

authRoutes.post('/sair', async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) await logout(getDb(c.env.DB), token);
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

authRoutes.post('/esqueci', async (c) => {
  const body = await readBody(c, forgotInput);
  if ('response' in body) return body.response;
  const result = await requestReset(
    getDb(c.env.DB),
    c.env,
    c.var.deps,
    body.data,
    clientIp(c),
    asLocale(getCookie(c, LANG_COOKIE)),
  );
  if (result === 'ok') return c.json({ ok: true });
  return c.json({ erro: result }, result === 'muitas_tentativas' ? 429 : 503);
});

authRoutes.post('/redefinir', async (c) => {
  const body = await readBody(c, resetInput);
  if ('response' in body) return body.response;
  const result = await resetPassword(getDb(c.env.DB), body.data, c.var.deps.now());
  return result === 'ok' ? c.json({ ok: true }) : c.json({ erro: result }, 400);
});

authRoutes.get('/sessao', async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  const user = token ? await sessionUser(getDb(c.env.DB), token, c.var.deps.now()) : null;
  return c.json({ logado: user !== null });
});
