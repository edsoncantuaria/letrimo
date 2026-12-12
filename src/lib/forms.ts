import type { ZodTypeAny, z } from 'zod';
import { MIN_PASSWORD } from './shared/validators';

export type Errors = Record<string, string>;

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
  return { errors };
}

export interface Strength {
  level: number;
  text: string;
}

export function passwordStrength(value: string): Strength {
  if (!value) return { level: 0, text: `Mínimo de ${MIN_PASSWORD} caracteres` };
  if (value.length < MIN_PASSWORD)
    return { level: 1, text: `Faltam ${MIN_PASSWORD - value.length} caracteres` };
  let level = 1;
  if (value.length >= 14) level += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) level += 1;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) level += 1;
  return { level, text: ['', 'Fraca', 'Média', 'Boa', 'Forte'][level] ?? 'Fraca' };
}

/** Aceita só caminhos internos no parâmetro `voltar` (evita redirecionamento para outro site). */
export const safeNext = (value: string | null, fallback: string): string =>
  value && /^\/[A-Za-z0-9_\-/]*$/.test(value) && !value.startsWith('//') ? value : fallback;
