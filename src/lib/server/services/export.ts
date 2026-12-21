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

export function toCsv(items: OutputItem[]): string {
  const head = [
    'titulo',
    'fonte',
    'link',
    'estado',
    'quando',
    'mensagem_telegram',
    'roteiro',
    'hashtags',
  ];
  const rows = items.map((i) =>
    [
      i.titulo,
      i.fonteNome,
      i.link,
      i.status,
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

export function toMarkdown(items: OutputItem[]): string {
  const blocks = items.map((i) =>
    [
      `## ${i.titulo.replace(/\n/g, ' ')}`,
      '',
      `Fonte: [${i.fonteNome}](${i.link}) · ${i.status}${when(i) ? ` · ${when(i)}` : ''}`,
      '',
      script(i),
      '',
      i.hashtags.join(' '),
    ].join('\n'),
  );
  return `# Roteiros do Letrimo\n\n${blocks.join('\n\n')}\n`;
}
