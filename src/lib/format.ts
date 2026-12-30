import { intlLocale, t } from './i18n';

const TZ = 'America/Sao_Paulo';

const dayKey = (ms: number): string => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
const hour = (ms: number): string =>
  new Date(ms).toLocaleTimeString(intlLocale(), {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
  });

/** pt-BR e es abreviam o mês com ponto ("dez."); o rótulo sai sem ele. */
const day = (ms: number, extra: Intl.DateTimeFormatOptions = {}): string =>
  new Date(ms)
    .toLocaleDateString(intlLocale(), {
      timeZone: TZ,
      day: '2-digit',
      month: 'short',
      ...extra,
    })
    .replace(/\./g, '');

/** "hoje, 09:12", "ontem, 16:02" ou "08 dez, 10:15", sempre no fuso de Brasília. */
export function whenLabel(ms: number, now = Date.now()): string {
  const key = dayKey(ms);
  if (key === dayKey(now)) return t('time.today', { time: hour(ms) });
  if (key === dayKey(now - 86_400_000)) return t('time.yesterday', { time: hour(ms) });
  return `${day(ms)}, ${hour(ms)}`;
}

export const dateLabel = (ms: number): string => day(ms, { year: 'numeric' });

export const longDate = (ms: number): string =>
  new Date(ms).toLocaleDateString(intlLocale(), { timeZone: 'UTC', dateStyle: 'long' });

export const numberLabel = (value: number, decimals?: number): string =>
  value.toLocaleString(
    intlLocale(),
    decimals === undefined
      ? {}
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals },
  );

export const everyLabel = (minutes: number): string =>
  minutes < 60 ? `${minutes} min` : `${minutes / 60} h`;

/** Valor de um <input type="datetime-local"> (horário local do navegador) em milissegundos. */
export const localInputToMs = (value: string): number => new Date(value).getTime();

/** Amanhã às 09:00 no horário local, em milissegundos. */
export function tomorrowAtNine(now: number): number {
  const next = new Date(now + 86_400_000);
  next.setHours(9, 0, 0, 0);
  return next.getTime();
}

export function toLocalInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const shortName = (name: string, max = 60): string =>
  name.length > max ? `${name.slice(0, max - 3).trim()}…` : name;
