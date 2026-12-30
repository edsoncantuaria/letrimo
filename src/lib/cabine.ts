import type { StoryDto, StoryStatus } from '$server/services/stories';
import { intlLocale } from './i18n';

export const STATUS_RANK: StoryStatus[] = [
  'falha',
  'revisao',
  'rascunho',
  'novo',
  'aprovado',
  'publicado',
];

const SORTERS: Record<string, (a: StoryDto, b: StoryDto) => number> = {
  recentes: (a, b) => b.hora - a.hora,
  antigas: (a, b) => a.hora - b.hora,
  titulo: (a, b) => a.titulo.localeCompare(b.titulo, intlLocale()),
  status: (a, b) =>
    STATUS_RANK.indexOf(a.status) - STATUS_RANK.indexOf(b.status) || b.hora - a.hora,
};

export function visibleStories(
  stories: StoryDto[],
  filter: string,
  order: string,
  query: string,
): StoryDto[] {
  const q = query.trim().toLowerCase();
  return stories
    .filter(
      (s) =>
        (filter === 'todos' || s.status === filter) &&
        (!q || `${s.titulo} ${s.fonteNome}`.toLowerCase().includes(q)),
    )
    .sort(SORTERS[order] ?? SORTERS.recentes!);
}
