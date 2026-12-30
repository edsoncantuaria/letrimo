import { describe, expect, it } from 'vitest';
import { DICTIONARIES, LOCALES, asLocale, fill, setLang } from '../../src/lib/i18n';
import { AREAS } from '../../src/lib/i18n/dictionaries';
import { fieldMessage, paymentMethod, storedError } from '../../src/lib/i18n/server-text';
import errors from '../../src/lib/i18n/messages/errors';
import {
  channelInput,
  loginInput,
  registerInput,
  sentencesInput,
  sourceInput,
} from '../../src/lib/shared/validators';

const keys = (dictionary: Record<string, string>): string[] => Object.keys(dictionary).sort();
const marks = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();

describe('dicionários', () => {
  it('têm as mesmas chaves nos três idiomas, sem valor vazio', () => {
    for (const area of AREAS)
      for (const locale of LOCALES) {
        expect(keys(area[locale])).toEqual(keys(area.en));
        for (const [key, value] of Object.entries(area[locale]))
          expect(value.trim(), `${locale}.${key}`).not.toBe('');
      }
  });

  it('não repetem chave entre áreas', () => {
    const all = AREAS.flatMap((area) => Object.keys(area.en));
    expect(all).toHaveLength(new Set(all).size);
    expect(keys(DICTIONARIES.en)).toHaveLength(all.length);
  });

  it('usam os mesmos marcadores {x} em cada idioma', () => {
    for (const [key, text] of Object.entries(DICTIONARIES.en))
      for (const locale of LOCALES)
        expect(marks(DICTIONARIES[locale][key as keyof typeof DICTIONARIES.en]), key).toEqual(
          marks(text),
        );
  });

  it('têm texto para todo código de erro da API', () => {
    const codes = Object.keys(errors.en).filter((key) => key.startsWith('error.'));
    const sources = import.meta.glob('../../src/lib/server/**/*.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const used = Object.values(sources)
      .join('\n')
      .matchAll(/(?:fail\(c, |erro: |Error\(\s*)'([a-z_]+)'/g);
    const missing = [...used]
      .map((match) => match[1]!)
      .filter((code) => !['erro_interno', 'assinatura_invalida'].includes(code))
      .filter((code) => !codes.includes(`error.${code}`));
    expect(missing).toEqual([]);
  });
});

describe('escolha do idioma', () => {
  it('usa inglês sem preferência válida salva', () => {
    expect(asLocale(undefined)).toBe('en');
    expect(asLocale('fr')).toBe('en');
    expect(asLocale('pt-BR')).toBe('pt-BR');
    expect(asLocale('es')).toBe('es');
  });

  it('preenche marcadores e mantém os desconhecidos', () => {
    expect(fill('{a} e {b}', { a: 1 })).toBe('1 e {b}');
  });
});

describe('textos vindos do servidor', () => {
  it('traduz todas as mensagens de validação dos schemas', () => {
    setLang('en');
    const results = [
      registerInput.safeParse({ nome: '', email: 'x', senha: 'curta', termos: false }),
      loginInput.safeParse({ email: 'x', senha: '' }),
      sourceInput.safeParse({ nome: '', url: 'ftp://x', cadaMinutos: 7 }),
      sentencesInput.safeParse({ frases: [''] }),
      channelInput.safeParse({ canal: 'x' }),
    ];
    for (const result of results)
      for (const issue of result.error!.issues)
        expect(fieldMessage(issue.message), issue.message).not.toBe(DICTIONARIES.en['valid.check']);
  });

  it('traduz erros salvos e preserva a resposta de terceiros', () => {
    setLang('en');
    expect(storedError('O servidor respondeu 503.')).toBe('The server answered 503.');
    expect(storedError('Redirecionamentos demais.')).toBe('Too many redirects.');
    expect(storedError('Forbidden: bot was kicked')).toBe(
      'Provider reply: Forbidden: bot was kicked',
    );
    expect(paymentMethod('Cartão final 6351')).toBe('Card ending 6351');
    expect(paymentMethod('pix')).toBe('pix');
  });
});
