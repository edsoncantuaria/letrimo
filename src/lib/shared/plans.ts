import { intlLocale } from '../i18n';

export type PlanId = 'solo' | 'redacao' | 'agencia';
export type PayMode = 'tudo' | 'parcelas' | 'metade';

export interface PlanInfo {
  id: PlanId;
  name: string;
  monthlyCents: number;
  scripts: number;
  sources: number;
}

export const PLANS: PlanInfo[] = [
  {
    id: 'solo',
    name: 'Solo',
    monthlyCents: 4900,
    scripts: 100,
    sources: 3,
  },
  {
    id: 'redacao',
    name: 'Redação',
    monthlyCents: 14900,
    scripts: 300,
    sources: 10,
  },
  {
    id: 'agencia',
    name: 'Agência',
    monthlyCents: 39900,
    scripts: 1000,
    sources: 40,
  },
];

export interface PeriodInfo {
  months: number;
  factor: number;
}

export const PERIODS: PeriodInfo[] = [
  { months: 3, factor: 3 },
  { months: 6, factor: 5.7 },
  { months: 12, factor: 10 },
];

export const TRIAL_DAYS = 7;
export const BALANCE_DAYS = 30;
export const MIN_INSTALLMENTS = 2;
export const MAX_INSTALLMENTS = 12;

/** Limites do período de teste: os mesmos do plano Solo. */
export const TRIAL_LIMITS = { scripts: 100, sources: 3 };

export const planById = (id: string): PlanInfo | undefined => PLANS.find((p) => p.id === id);

export function totalCents(plan: PlanInfo, months: number): number {
  const period = PERIODS.find((p) => p.months === months);
  return period ? Math.round(plan.monthlyCents * period.factor) : 0;
}

/** Valor cobrado agora: metade no modo “metade”, o total nos demais. */
export const dueNowCents = (total: number, mode: PayMode): number =>
  mode === 'metade' ? Math.ceil(total / 2) : total;

export const installmentCents = (total: number, installments: number): number =>
  Math.ceil(total / installments);

export function brl(cents: number, locale: string = intlLocale()): string {
  return (cents / 100).toLocaleString(locale, { style: 'currency', currency: 'BRL' });
}
