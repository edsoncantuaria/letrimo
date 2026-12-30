import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { LANG_COOKIE, type Locale, asLocale } from '../../i18n';

/** Idioma escolhido por quem faz a requisição (cookie da interface); sem ele, inglês. */
export const localeOf = (c: Context): Locale => asLocale(getCookie(c, LANG_COOKIE));
