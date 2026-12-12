import { describe, expect, it } from 'vitest';
import {
  PERIODS,
  PLANS,
  dueNowCents,
  installmentCents,
  totalCents,
} from '../../src/lib/shared/plans';
import {
  countWords,
  fitsInThirty,
  formatClock,
  matchOriginal,
  pieces,
  splitOriginal,
  timeline,
  totalSeconds,
} from '../../src/lib/shared/script';

describe('tempo do roteiro', () => {
  it('conta palavras ignorando os colchetes de lacuna', () => {
    expect(countWords('O prazo é [[não informado]] aqui.')).toBe(6);
  });

  it('marca início e duração de cada frase em sequência a 2,7 palavras por segundo', () => {
    const slots = timeline(['um dois três', 'quatro cinco seis sete oito']);
    expect(slots[0]).toEqual({ start: 0, duration: 3 / 2.7 });
    expect(slots[1]?.start).toBeCloseTo(3 / 2.7);
  });

  it('diz se cabe nos 30 s', () => {
    expect(fitsInThirty(['palavra '.repeat(80).trim()])).toBe(true);
    expect(fitsInThirty(['palavra '.repeat(82).trim()])).toBe(false);
    expect(totalSeconds([])).toBe(0);
  });

  it('formata o relógio em mm:ss', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(75.9)).toBe('01:15');
    expect(formatClock(-3)).toBe('00:00');
  });

  it('separa os trechos marcados como não informado', () => {
    expect(pieces('Prazo [[não informado]] hoje.')).toEqual([
      { text: 'Prazo ', gap: false },
      { text: 'não informado', gap: true },
      { text: ' hoje.', gap: false },
    ]);
  });

  it('acha o trecho do texto original que mais se parece com a frase', () => {
    const original = splitOriginal(
      'A prefeitura anunciou uma ciclovia. A obra começa em março. O prazo não foi divulgado.',
    );
    expect(original).toHaveLength(3);
    expect(matchOriginal('A obra deve começar em março.', original)).toBe(1);
    expect(matchOriginal('qualquer coisa', [])).toBe(-1);
  });
});

describe('planos e cobrança', () => {
  const redacao = PLANS.find((p) => p.id === 'redacao');

  it('calcula o total por período em centavos', () => {
    if (!redacao) throw new Error('plano ausente');
    expect(PERIODS.map((p) => totalCents(redacao, p.months))).toEqual([44700, 84930, 149000]);
  });

  it('metade agora arredonda para cima e o resto fecha o total', () => {
    expect(dueNowCents(14700, 'metade')).toBe(7350);
    expect(dueNowCents(84930, 'metade') + 84930 - dueNowCents(84930, 'metade')).toBe(84930);
    expect(dueNowCents(14700, 'tudo')).toBe(14700);
  });

  it('parcela de 2 a 12 vezes', () => {
    expect(installmentCents(149000, 12)).toBe(12417);
    expect(installmentCents(149000, 2)).toBe(74500);
  });
});
