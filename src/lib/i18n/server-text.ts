import { MIN_PASSWORD } from '../shared/limits';
import { DICTIONARIES, type Key, type Params, fill, t } from './index';

/** A API devolve e grava textos em pt-BR; a tela os reconhece pelo texto e traduz. */
const PARAMS: Params = { min: MIN_PASSWORD };

const known = (prefix: 'valid.' | 'stored.', text: string): Key | undefined =>
  (Object.keys(DICTIONARIES['pt-BR']) as Key[]).find(
    (key) => key.startsWith(prefix) && fill(DICTIONARIES['pt-BR'][key], PARAMS) === text,
  );

/** Mensagem de validação de campo (cliente ou servidor) no idioma ativo. */
export const fieldMessage = (text: string): string =>
  t(known('valid.', text) ?? 'valid.check', PARAMS);

/** Erro de coleta ou de publicação salvo no banco. Texto de terceiro vai junto do aviso traduzido. */
export function storedError(text: string | null): string {
  if (!text) return t('stored.unknown');
  const status = /^O servidor respondeu (\d+)\.$/.exec(text)?.[1];
  if (status) return t('stored.httpStatus', { status });
  const key = known('stored.', text);
  return key ? t(key) : t('stored.providerSaid', { detail: text });
}

export function paymentMethod(method: string): string {
  const last4 = /^Cartão final (\w+)$/.exec(method)?.[1];
  return last4 ? t('stored.cardEnding', { last4 }) : method;
}
