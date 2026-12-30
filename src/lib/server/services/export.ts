import { type Locale, translate } from '../../i18n';
import { stripMarks } from '../../shared/script';
import type { OutputItem } from './publishing';

const BOM = String.fromCharCode(0xfeff);

export type ExportScope = 'todos' | 'aba' | 'item';

export function selectItems(
  output: { fila: OutputItem[]; historico: OutputItem[] },
  scope: ExportScope,
  tab: 'fila' | 'historico',
  itemId?: string,
): OutputItem[] {
  const all = [...output.fila, ...output.historico];
  if (scope === 'todos') return all;
  if (scope === 'aba') return output[tab];
  return all.filter((item) => item.id === itemId);
}

const when = (item: OutputItem): string => {
  const at = item.agendadoPara ?? item.enviadoEm;
  return at ? new Date(at).toISOString() : '';
};

const script = (item: OutputItem): string => item.frases.map(stripMarks).join(' ');

/** Neutraliza fórmulas de planilha (=, +, -, @) antes de aspar o valor. */
const cell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

const COLUMNS = [
  'title',
  'source',
  'link',
  'status',
  'when',
  'message',
  'script',
  'hashtags',
] as const;

const statusName = (item: OutputItem, locale: Locale): string =>
  translate(locale, `export.status.${item.status}`);

export function toCsv(items: OutputItem[], locale: Locale): string {
  const head = COLUMNS.map((column) => translate(locale, `export.col.${column}`));
  const rows = items.map((i) =>
    [
      i.titulo,
      i.fonteNome,
      i.link,
      statusName(i, locale),
      when(i),
      i.mensagem ?? '',
      script(i),
      i.hashtags.join(' '),
    ]
      .map(cell)
      .join(','),
  );
  return `${BOM}${[head.join(','), ...rows].join('\r\n')}\r\n`;
}

export function toMarkdown(items: OutputItem[], locale: Locale): string {
  const blocks = items.map((i) =>
    [
      `## ${i.titulo.replace(/\n/g, ' ')}`,
      '',
      `${translate(locale, 'export.source')}: [${i.fonteNome}](${i.link}) · ${statusName(i, locale)}${when(i) ? ` · ${when(i)}` : ''}`,
      '',
      script(i),
      '',
      i.hashtags.join(' '),
    ].join('\n'),
  );
  return `# ${translate(locale, 'export.heading')}\n\n${blocks.join('\n\n')}\n`;
}
