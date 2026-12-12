/** Regras do roteiro de 30 s, compartilhadas entre o servidor e a Cabine. */
export const WORDS_PER_SECOND = 2.7;
export const MAX_SECONDS = 30;
export const SENTENCES_PER_SCRIPT = 5;
export const GAP_LABEL = 'não informado';

const MARKS = /\[\[|\]\]/g;
const MARKED = /\[\[(.+?)\]\]/g;

export const stripMarks = (text: string): string => text.replace(MARKS, '');

export const countWords = (text: string): number =>
  stripMarks(text).trim().split(/\s+/).filter(Boolean).length;

export const sentenceSeconds = (text: string): number => countWords(text) / WORDS_PER_SECOND;

export interface Slot {
  start: number;
  duration: number;
}

/** Início e duração de cada frase, em segundos, lidas em sequência. */
export function timeline(sentences: string[]): Slot[] {
  let elapsed = 0;
  return sentences.map((sentence) => {
    const duration = sentenceSeconds(sentence);
    const slot = { start: elapsed, duration };
    elapsed += duration;
    return slot;
  });
}

export const totalSeconds = (sentences: string[]): number =>
  sentences.reduce((sum, sentence) => sum + sentenceSeconds(sentence), 0);

export const fitsInThirty = (sentences: string[]): boolean =>
  totalSeconds(sentences) <= MAX_SECONDS;

export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(whole / 60)).padStart(2, '0');
  return `${mm}:${String(whole % 60).padStart(2, '0')}`;
}

export type Piece = { text: string; gap: boolean };

/** Quebra a frase em trechos normais e trechos marcados como “não informado”. */
export function pieces(sentence: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const match of sentence.matchAll(MARKED)) {
    const at = match.index ?? 0;
    if (at > last) out.push({ text: sentence.slice(last, at), gap: false });
    out.push({ text: match[1] ?? '', gap: true });
    last = at + match[0].length;
  }
  if (last < sentence.length) out.push({ text: sentence.slice(last), gap: false });
  return out;
}

export const hasGap = (sentence: string): boolean => /\[\[.+?\]\]/.test(sentence);

export const splitOriginal = (text: string): string[] =>
  (text.match(/[^.!?]+[.!?]*\s*/g) ?? []).map((s) => s.trim()).filter(Boolean);

const stems = (text: string): Set<string> =>
  new Set(
    (
      stripMarks(text)
        .toLowerCase()
        .match(/[a-zà-ú0-9$]{5,}/g) ?? []
    ).map((word) => word.slice(0, 5)),
  );

/** Índice da frase do texto original com mais palavras em comum com a frase do roteiro. */
export function matchOriginal(sentence: string, original: string[]): number {
  if (!original.length) return -1;
  const wanted = stems(sentence);
  let best = -1;
  let bestScore = 0;
  original.forEach((candidate, index) => {
    const score = [...stems(candidate)].filter((stem) => wanted.has(stem)).length;
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}
