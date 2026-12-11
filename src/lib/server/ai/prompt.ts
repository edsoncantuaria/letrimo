import { z } from 'zod';
import { GAP_LABEL } from '../../shared/script';

/** Troque a versão a cada mudança de texto: ela é gravada em cada roteiro gerado. */
export const PROMPT_VERSION = 'v1';

export type Tone = 'neutro' | 'direto' | 'leve';

const TONES: Record<Tone, string> = {
  neutro: 'tom neutro, de telejornal',
  direto: 'tom direto, de frases curtas, para Shorts e Reels',
  leve: 'tom leve e próximo, para redes sociais, sem gírias',
};

export interface ArticleInput {
  title: string;
  body: string;
  sourceName: string;
}

export function buildMessages(article: ArticleInput, tone: Tone): { role: 'system' | 'user'; content: string }[] {
  const system = [
    'Você escreve roteiros de locução de 30 segundos em português do Brasil a partir de UMA notícia.',
    `Estilo: ${TONES[tone]}.`,
    'Regras obrigatórias:',
    '- Escreva exatamente 4 frases, no máximo 60 palavras no total. Números por extenso, como se fala.',
    '- Use SOMENTE fatos presentes no texto da notícia. Nunca complete com conhecimento próprio.',
    `- Quando a notícia deixar de informar algo relevante (prazo, valor, horário, percentual), escreva a frase dizendo isso e marque o trecho como [[${GAP_LABEL}]] com colchetes duplos.`,
    '- Liste em "lacunas" cada informação que a notícia não traz.',
    '- Em "resumo" escreva até 2 frases objetivas. Em "hashtags" de 3 a 5 palavras-chave com #.',
    '- A fonte é citada pelo sistema; não escreva a frase de fonte.',
    'Responda SOMENTE com JSON: {"resumo": string, "frases": string[4], "hashtags": string[], "lacunas": string[]}.',
  ].join('\n');
  const user = `Fonte: ${article.sourceName}\nTítulo: ${article.title}\nTexto da notícia:\n${article.body || '(a fonte não trouxe texto; use só o título e marque o restante como não informado)'}`;
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

const output = z.object({
  resumo: z.string().trim().min(1).max(700),
  frases: z.array(z.string().trim().min(1).max(400)).min(3).max(6),
  hashtags: z.array(z.string()).max(8).default([]),
  lacunas: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
});

export interface GeneratedScript {
  summary: string;
  sentences: string[];
  hashtags: string[];
  gaps: string[];
}

export const citation = (sourceName: string): string => `Fonte: ${sourceName}. A matéria completa está no link abaixo.`;

export const normalizeTag = (tag: string): string | null => {
  const clean = tag.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '');
  return clean ? `#${clean.slice(0, 40)}` : null;
};

/** Interpreta a resposta do modelo (aceita cerca de código) e acrescenta a frase de fonte. */
export function parseOutput(raw: string, sourceName: string): GeneratedScript {
  const json = /\{[\s\S]*\}/.exec(raw)?.[0];
  if (!json) throw new Error('A IA não devolveu JSON.');
  const parsed = output.parse(JSON.parse(json));
  const hashtags = [...new Set(parsed.hashtags.map(normalizeTag).filter((t): t is string => t !== null))];
  const sentences = [...parsed.frases.slice(0, 4), citation(sourceName)];
  const marked = sentences.some((s) => s.includes('[['));
  const gaps = parsed.lacunas.length || !marked ? parsed.lacunas : [`Trecho marcado como ${GAP_LABEL}`];
  return { summary: parsed.resumo, sentences, hashtags, gaps };
}
