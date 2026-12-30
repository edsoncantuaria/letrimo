import { redirect, type Handle } from '@sveltejs/kit';
import { LANG_COOKIE, asLocale } from '$lib/i18n';
import { createApp } from '$server/app';
import { SESSION_COOKIE } from '$server/auth/middleware';
import { sessionUser } from '$server/auth/service';
import { getDb } from '$server/db/client';

const api = createApp();
const APP_PREFIXES = ['/pauta', '/cabine', '/saida', '/planos', '/recibo'];
const GUEST_ONLY = ['/entrar', '/criar-conta'];

const startsWithAny = (path: string, prefixes: string[]): boolean =>
  prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

export const handle: Handle = async ({ event, resolve }) => {
  const platform = event.platform;
  if (!platform)
    throw new Error('Este app precisa rodar no Cloudflare Workers (wrangler dev ou deploy).');
  const path = event.url.pathname;
  if (path.startsWith('/api/')) return api.fetch(event.request, platform.env, platform.context);

  const token = event.cookies.get(SESSION_COOKIE);
  event.locals.user = token ? await sessionUser(getDb(platform.env.DB), token, Date.now()) : null;
  if (!event.locals.user && startsWithAny(path, APP_PREFIXES))
    redirect(303, `/entrar?voltar=${encodeURIComponent(path)}`);
  if (event.locals.user && startsWithAny(path, GUEST_ONLY)) redirect(303, '/cabine');

  event.locals.lang = asLocale(event.cookies.get(LANG_COOKIE));
  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%letrimo.lang%', event.locals.lang),
  });
  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  response.headers.set('x-frame-options', 'DENY');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  return response;
};
