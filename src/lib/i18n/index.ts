import { DICTIONARIES, type Key } from './dictionaries';

export { DICTIONARIES, type Key };

export const LOCALES = ['en', 'pt-BR', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LANG_COOKIE = 'letrimo_lang';

export const LOCALE_CODES: Record<Locale, string> = { en: 'EN', 'pt-BR': 'PT', es: 'ES' };

const INTL: Record<Locale, string> = { en: 'en-US', 'pt-BR': 'pt-BR', es: 'es-ES' };

/** Idioma salvo válido ou o padrão. O idioma do navegador nunca entra na escolha. */
export const asLocale = (value: unknown): Locale =>
  LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;

const saved = (): Locale =>
  asLocale(
    typeof document === 'undefined'
      ? undefined
      : new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([^;]+)`).exec(document.cookie)?.[1],
  );

/**
 * Idioma ativo da tela. No navegador vem do cookie; no servidor o layout raiz o define antes de
 * cada render (síncrono). Código de API e e-mail recebe o idioma por parâmetro.
 */
let current: Locale = saved();

export const lang = (): Locale => current;
export const setLang = (locale: Locale): void => {
  current = locale;
};
export const intlLocale = (locale: Locale = current): string => INTL[locale];

export type Params = Record<string, string | number>;

export const fill = (text: string, params: Params = {}): string =>
  text.replace(/\{(\w+)\}/g, (mark, name: string) => String(params[name] ?? mark));

export const translate = (locale: Locale, key: Key, params?: Params): string =>
  fill(DICTIONARIES[locale][key], params);

export const t = (key: Key, params?: Params): string => translate(current, key, params);

type PluralBase = Key extends infer K ? (K extends `${infer Base}.one` ? Base : never) : never;

export const tn = (base: PluralBase, n: number, params?: Params): string =>
  t(`${base}.${n === 1 ? 'one' : 'other'}` as Key, { n, ...params });

/** Grava a preferência e recarrega: servidor e telas passam a usar o mesmo idioma. */
export function chooseLang(locale: Locale): void {
  if (locale === current) return;
  document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}
