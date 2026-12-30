import errors from '../i18n/messages/errors';

/** Texto em pt-BR devolvido pela API para cada código; a tela traduz pelo código. */
const PT: Record<string, string> = errors['pt-BR'];

export const messageFor = (code: string): string => PT[`error.${code}`] ?? PT['error.fallback']!;
