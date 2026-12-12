import { z } from 'zod';
import { MAX_INSTALLMENTS, MIN_INSTALLMENTS, PERIODS, PLANS } from './plans';

export const MIN_PASSWORD = 10;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Digite um e-mail válido, como nome@empresa.com.br.')
  .max(120);
const password = z
  .string()
  .min(MIN_PASSWORD, `Use pelo menos ${MIN_PASSWORD} caracteres.`)
  .max(200, 'A senha pode ter no máximo 200 caracteres.');

export const registerInput = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome.').max(60),
  email,
  senha: password,
  termos: z.literal(true, { errorMap: () => ({ message: 'Aceite os termos para continuar.' }) }),
});
export const loginInput = z.object({
  email,
  senha: z.string().min(1, 'Digite a sua senha.').max(200),
});
export const forgotInput = z.object({ email });
export const resetInput = z.object({ token: z.string().min(20).max(200), senha: password });

export const FEED_INTERVALS = [30, 60, 120, 360] as const;

export const sourceInput = z.object({
  nome: z.string().trim().min(2, 'Dê um nome para reconhecer a fonte na fila.').max(120),
  url: z
    .string()
    .trim()
    .max(500)
    .url('Use um endereço completo, com http:// ou https://')
    .refine(
      (value) => /^https?:\/\//i.test(value),
      'Use um endereço completo, com http:// ou https://',
    ),
  cadaMinutos: z
    .number()
    .int()
    .refine(
      (value) => (FEED_INTERVALS as readonly number[]).includes(value),
      'Escolha um intervalo da lista.',
    ),
});
export const sourcePatch = z.object({ ativa: z.boolean() });

export const settingsInput = z.object({ tom: z.enum(['neutro', 'direto', 'leve']) });

export const sentencesInput = z.object({
  frases: z
    .array(
      z.string().trim().min(1, 'Nenhuma frase pode ficar vazia.').max(400, 'Frase longa demais.'),
    )
    .min(3, 'O roteiro precisa de pelo menos 3 frases.')
    .max(8, 'O roteiro pode ter no máximo 8 frases.'),
});

const TAG = /^#[\p{L}\p{N}_]{1,40}$/u;
export const hashtagsInput = z.object({
  hashtags: z
    .string()
    .trim()
    .max(300)
    .refine(
      (value) =>
        value
          .split(/\s+/)
          .filter(Boolean)
          .every((tag) => TAG.test(tag)),
      'Cada hashtag começa com # e usa só letras, números ou _.',
    ),
});

export const CHANNEL_HANDLE = /^@[A-Za-z][A-Za-z0-9_]{4,31}$/;
export const channelInput = z.object({
  canal: z
    .string()
    .trim()
    .regex(CHANNEL_HANDLE, 'Use o @ do canal, com 5 a 32 letras, números ou _.'),
});
export const channelPrefsInput = z
  .object({ linkPreview: z.boolean(), hashtagsOn: z.boolean(), footerOn: z.boolean() })
  .partial();

export const scheduleInput = z.object({
  quando: z.number().int().positive('Escolha um horário no futuro.'),
});

export const checkoutInput = z
  .object({
    plano: z.enum(PLANS.map((p) => p.id) as [string, ...string[]]),
    meses: z.number().refine((m) => PERIODS.some((p) => p.months === m), 'Período inválido.'),
    modo: z.enum(['tudo', 'parcelas', 'metade']),
    parcelas: z.number().int().min(MIN_INSTALLMENTS).max(MAX_INSTALLMENTS).optional(),
  })
  .refine((v) => v.modo !== 'parcelas' || v.parcelas !== undefined, {
    message: 'Escolha de 2 a 12 parcelas.',
    path: ['parcelas'],
  });

export const exportQuery = z.object({
  formato: z.enum(['csv', 'md']),
  escopo: z.enum(['todos', 'aba', 'item']),
  aba: z.enum(['fila', 'historico']).optional(),
  item: z.string().max(64).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutInput>;
export type SourceInput = z.infer<typeof sourceInput>;
