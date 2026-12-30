import type { ZodTypeAny, z } from 'zod';
import { type Key, t } from './i18n';
import { fieldMessage } from './i18n/server-text';
import { MIN_PASSWORD } from './shared/validators';

export type Errors = Record<string, string>;

/** Traduz o mapa de erros por campo devolvido pelo schema ou pela API. */
export const translateFields = (fields: Errors): Errors =>
  Object.fromEntries(Object.entries(fields).map(([key, text]) => [key, fieldMessage(text)]));

/** Valida no cliente com o mesmo schema do servidor; devolve a primeira mensagem de cada campo. */
export function validate<S extends ZodTypeAny>(
  schema: S,
  values: unknown,
): { data: z.infer<S> } | { errors: Errors } {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data };
  const errors: Errors = {};
  for (const issue of result.error.issues)
    errors[String(issue.path[0] ?? 'form')] ??= issue.message;
  return { errors: translateFields(errors) };
}

export interface Strength {
  level: number;
  text: string;
}

export function passwordStrength(value: string): Strength {
  if (!value) return { level: 0, text: t('strength.min', { n: MIN_PASSWORD }) };
  if (value.length < MIN_PASSWORD)
    return { level: 1, text: t('strength.missing', { n: MIN_PASSWORD - value.length }) };
  let level = 1;
  if (value.length >= 14) level += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) level += 1;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) level += 1;
  return { level, text: t(`strength.${Math.min(level, 4)}` as Key) };
}

/** Aceita só caminhos internos no parâmetro `voltar` (evita redirecionamento para outro site). */
export const safeNext = (value: string | null, fallback: string): string =>
  value && /^\/[A-Za-z0-9_\-/]*$/.test(value) && !value.startsWith('//') ? value : fallback;
