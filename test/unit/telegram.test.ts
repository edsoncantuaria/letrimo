import { describe, expect, it } from 'vitest';
import { PROMPT_VERSION, normalizeTag, parseOutput } from '../../src/lib/server/ai/prompt';
import { toCsv } from '../../src/lib/server/services/export';
import type { OutputItem } from '../../src/lib/server/services/publishing';
import { formatMessage } from '../../src/lib/server/providers/telegram';

const parts = {
  title: 'Taxa <alta> & baixa',
  sentences: ['Frase [[não informado]].', 'Fonte: X.'],
  hashtags: ['#Um', '#Dois'],
  sourceName: 'Gazeta "A"',
  link: 'https://x.example/a?b=1&c=2',
};

describe('mensagem do Telegram', () => {
  it('escapa HTML e monta título, roteiro, hashtags e rodapé', () => {
    const text = formatMessage(parts, { hashtagsOn: true, footerOn: true });
    expect(text).toContain('<b>Taxa &lt;alta&gt; &amp; baixa</b>');
    expect(text).toContain('Frase não informado. Fonte: X.');
    expect(text).toContain('#Um #Dois');
    expect(text).toContain('<a href="https://x.example/a?b=1&amp;c=2">Gazeta "A"</a>');
  });

  it('omite hashtags e rodapé quando desligados', () => {
    const text = formatMessage(parts, { hashtagsOn: false, footerOn: false });
    expect(text).not.toContain('#');
    expect(text).not.toContain('<a');
  });

  it('respeita o limite de 4096 caracteres', () => {
    const text = formatMessage(
      { ...parts, sentences: ['a'.repeat(5000)] },
      { hashtagsOn: true, footerOn: true },
    );
    expect(text.length).toBeLessThanOrEqual(4096);
  });
});

describe('resposta da IA', () => {
  it('aceita JSON com cerca de código, normaliza hashtags e acrescenta a fonte', () => {
    const raw =
      '```json\n{"resumo":"R","frases":["a","b","c","d"],"hashtags":["Sul","#sul","!!"],"lacunas":[]}\n```';
    const out = parseOutput(raw, 'Gazeta');
    expect(out.sentences).toHaveLength(5);
    expect(out.sentences[4]).toBe('Fonte: Gazeta. A matéria completa está no link abaixo.');
    expect(out.hashtags).toEqual(['#Sul', '#sul']);
  });

  it('registra uma lacuna quando há marcação e a lista veio vazia', () => {
    const raw =
      '{"resumo":"R","frases":["a [[não informado]]","b","c","d"],"hashtags":[],"lacunas":[]}';
    expect(parseOutput(raw, 'G').gaps).toHaveLength(1);
  });

  it('falha com mensagem clara quando não há JSON ou faltam frases', () => {
    expect(() => parseOutput('desculpe, não posso', 'G')).toThrow('JSON');
    expect(() => parseOutput('{"resumo":"R","frases":["a"]}', 'G')).toThrow();
  });

  it('versiona o prompt e limpa símbolos das hashtags', () => {
    expect(PROMPT_VERSION).toMatch(/^v\d+$/);
    expect(normalizeTag('São Paulo!')).toBe('#SãoPaulo');
    expect(normalizeTag('###')).toBeNull();
  });
});

describe('exportação CSV', () => {
  it('neutraliza fórmulas e dobra aspas', () => {
    const item: OutputItem = {
      id: '1',
      noticiaId: 'n',
      titulo: '=HYPERLINK("x")',
      fonteNome: 'Fonte, "A"',
      status: 'publicado',
      agendadoPara: null,
      enviadoEm: null,
      mensagem: null,
      erro: null,
      link: 'https://x.example',
      resumo: 'r',
      frases: ['Uma.'],
      hashtags: ['#a'],
    };
    const csv = toCsv([item], 'pt-BR');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"Fonte, ""A"""');
  });
});
