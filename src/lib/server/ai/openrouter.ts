import type { Env } from '../env';
import {
  type ArticleInput,
  type GeneratedScript,
  type Tone,
  buildMessages,
  parseOutput,
} from './prompt';

const DEFAULT_BASE = 'https://openrouter.ai/api/v1';
const TIMEOUT_MS = 45_000;

export class AiError extends Error {
  constructor(
    readonly code: 'ia_nao_configurada' | 'ia_indisponivel',
    message: string,
  ) {
    super(message);
  }
}

export interface Generation extends GeneratedScript {
  model: string;
}

async function callModel(
  fetchFn: typeof fetch,
  env: Env,
  model: string,
  article: ArticleInput,
  tone: Tone,
): Promise<GeneratedScript> {
  const response = await fetchFn(`${env.OPENROUTER_API_BASE ?? DEFAULT_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.OPENROUTER_API_KEY ?? ''}`,
      'content-type': 'application/json',
      'x-title': 'Letrimo',
    },
    body: JSON.stringify({
      model,
      messages: buildMessages(article, tone),
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 800,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`OpenRouter respondeu ${response.status}`);
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return parseOutput(payload.choices?.[0]?.message?.content ?? '', article.sourceName);
}

/** Tenta o modelo principal e, se falhar, o de reserva (ambos por variável de ambiente). */
export async function generateScript(
  fetchFn: typeof fetch,
  env: Env,
  article: ArticleInput,
  tone: Tone,
): Promise<Generation> {
  if (!env.OPENROUTER_API_KEY || !env.OPENROUTER_MODEL) {
    throw new AiError(
      'ia_nao_configurada',
      'A IA não está configurada neste ambiente (OPENROUTER_API_KEY e OPENROUTER_MODEL).',
    );
  }
  const models = [env.OPENROUTER_MODEL, env.OPENROUTER_FALLBACK_MODEL].filter((m): m is string =>
    Boolean(m),
  );
  for (const model of models) {
    try {
      return { ...(await callModel(fetchFn, env, model, article, tone)), model };
    } catch (error) {
      console.error('ia_falhou', model, error instanceof Error ? error.message : 'erro');
    }
  }
  throw new AiError(
    'ia_indisponivel',
    'Não foi possível gerar o roteiro agora. Nada foi alterado; tente de novo em instantes.',
  );
}
