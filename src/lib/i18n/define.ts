/** Junta os três idiomas de uma área; o tipo obriga as mesmas chaves do inglês. */
export function defineMessages<K extends string>(
  en: Record<K, string>,
  ptBR: Record<NoInfer<K>, string>,
  es: Record<NoInfer<K>, string>,
): { en: Record<K, string>; 'pt-BR': Record<K, string>; es: Record<K, string> } {
  return { en, 'pt-BR': ptBR, es };
}
