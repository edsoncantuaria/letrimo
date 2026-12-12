import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { messageFor } from '../../shared/errors';
import { AiError } from '../ai/openrouter';
import { PaymentError } from '../providers/mercadopago';
import { TelegramError } from '../providers/telegram';

const STATUS: Record<string, ContentfulStatusCode> = {
  nao_encontrada: 404,
  estado_invalido: 409,
  plano_expirado: 402,
  limite_do_plano: 402,
  muitas_tentativas: 429,
  sem_canal: 409,
  horario_passado: 400,
  canal_em_uso: 409,
  fonte_duplicada: 409,
  sem_saldo: 409,
  ia_nao_configurada: 503,
  ia_indisponivel: 502,
  telegram_nao_configurado: 503,
  canal_invalido: 400,
  sem_permissao: 400,
  telegram_indisponivel: 502,
  pagamento_nao_configurado: 503,
  pagamento_indisponivel: 502,
};

export function fail(c: Context, code: string) {
  return c.json({ erro: code, mensagem: messageFor(code) }, STATUS[code] ?? 400);
}

/** Converte os erros tipados dos provedores em resposta; relança o que for inesperado. */
export function failFrom(c: Context, error: unknown) {
  if (error instanceof AiError || error instanceof TelegramError || error instanceof PaymentError) {
    const message =
      error.code === 'canal_invalido' && error.message ? error.message : messageFor(error.code);
    return c.json({ erro: error.code, mensagem: message }, STATUS[error.code] ?? 400);
  }
  throw error;
}
