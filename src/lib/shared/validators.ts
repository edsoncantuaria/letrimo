import { z } from 'zod';
import validation from '../i18n/messages/errors';
import { MIN_PASSWORD } from './limits';
import { MAX_INSTALLMENTS, MIN_INSTALLMENTS, PERIODS, PLANS } from './plans';

export { MIN_PASSWORD };

/** O schema fala pt-BR (contrato da API); a tela traduz pelo texto (`fieldMessage`). */
const PT = validation['pt-BR'];

const email = z.string().trim().toLowerCase().email(PT['valid.email']).max(120);
const password = z
  .string()
  .min(MIN_PASSWORD, PT['valid.passwordMin'].replace('{min}', String(MIN_PASSWORD)))
  .max(200, PT['valid.passwordMax']);

export const registerInput = z.object({
  nome: z.string().trim().min(2, PT['valid.name']).max(60),
  email,
  senha: password,
  termos: z.literal(true, { errorMap: () => ({ message: PT['valid.terms'] }) }),
});
export const loginInput = z.object({
  email,
  senha: z.string().min(1, PT['valid.passwordRequired']).max(200),
});
export const forgotInput = z.object({ email });
export const resetInput = z.object({ token: z.string().min(20).max(200), senha: password });

export const FEED_INTERVALS = [30, 60, 120, 360] as const;

export const sourceInput = z.object({
  nome: z.string().trim().min(2, PT['valid.sourceName']).max(120),
  url: z
    .string()
    .trim()
    .max(500)
    .url(PT['valid.url'])
    .refine((value) => /^https?:\/\//i.test(value), PT['valid.url']),
  cadaMinutos: z
    .number()
    .int()
    .refine((value) => (FEED_INTERVALS as readonly number[]).includes(value), PT['valid.interval']),
});
export const sourcePatch = z.object({ ativa: z.boolean() });

export const settingsInput = z.object({ tom: z.enum(['neutro', 'direto', 'leve']) });

export const sentencesInput = z.object({
  frases: z
    .array(z.string().trim().min(1, PT['valid.sentenceEmpty']).max(400, PT['valid.sentenceLong']))
    .min(3, PT['valid.sentencesMin'])
    .max(8, PT['valid.sentencesMax']),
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
      PT['valid.hashtag'],
    ),
});

export const CHANNEL_HANDLE = /^@[A-Za-z][A-Za-z0-9_]{4,31}$/;
export const channelInput = z.object({
  canal: z.string().trim().regex(CHANNEL_HANDLE, PT['valid.channel']),
});
export const channelPrefsInput = z
  .object({ linkPreview: z.boolean(), hashtagsOn: z.boolean(), footerOn: z.boolean() })
  .partial();

export const scheduleInput = z.object({
  quando: z.number().int().positive(PT['valid.future']),
});

export const checkoutInput = z
  .object({
    plano: z.enum(PLANS.map((p) => p.id) as [string, ...string[]]),
    meses: z.number().refine((m) => PERIODS.some((p) => p.months === m), PT['valid.period']),
    modo: z.enum(['tudo', 'parcelas', 'metade']),
    parcelas: z.number().int().min(MIN_INSTALLMENTS).max(MAX_INSTALLMENTS).optional(),
  })
  .refine((v) => v.modo !== 'parcelas' || v.parcelas !== undefined, {
    message: PT['valid.installments'],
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
