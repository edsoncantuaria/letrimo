import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import type { AppBindings } from '../env';
import { getDb } from '../db/client';
import { sessionUser } from './service';

export const SESSION_COOKIE = 'letrimo_session';

/** Exige sessão válida; coloca o usuário (e, portanto, a workspace) no contexto. */
export const requireSession = createMiddleware<AppBindings>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  const user = token ? await sessionUser(getDb(c.env.DB), token, c.var.deps.now()) : null;
  if (!user) return c.json({ erro: 'nao_autenticado' }, 401);
  c.set('user', user);
  return next();
});

/** Mutações só do próprio site (defesa extra além do SameSite=Lax). */
export const sameOriginOnly = createMiddleware<AppBindings>(async (c, next) => {
  const origin = c.req.header('origin');
  if (origin && c.req.method !== 'GET' && new URL(origin).host !== new URL(c.req.url).host) {
    return c.json({ erro: 'origem_invalida' }, 403);
  }
  return next();
});
