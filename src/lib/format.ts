const TZ = 'America/Sao_Paulo';

const dayKey = (ms: number): string => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
const hour = (ms: number): string =>
  new Date(ms).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

/** "hoje, 09:12", "ontem, 16:02" ou "08 dez, 10:15", sempre no fuso de Brasília. */
export function whenLabel(ms: number, now = Date.now()): string {
  const day = dayKey(ms);
  if (day === dayKey(now)) return `hoje, ${hour(ms)}`;
  if (day === dayKey(now - 86_400_000)) return `ontem, ${hour(ms)}`;
  const date = new Date(ms)
    .toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: 'short' })
    .replace('.', '');
  return `${date}, ${hour(ms)}`;
}

export const dateLabel = (ms: number): string =>
  new Date(ms)
    .toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '');

export const everyLabel = (minutes: number): string =>
  minutes < 60 ? `${minutes} min` : `${minutes / 60} h`;

export const plural = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;

/** Valor de um <input type="datetime-local"> (horário local do navegador) em milissegundos. */
export const localInputToMs = (value: string): number => new Date(value).getTime();

/** Amanhã às 09:00 no horário local, em milissegundos. */
export function tomorrowAtNine(now: number): number {
  const day = new Date(now + 86_400_000);
  day.setHours(9, 0, 0, 0);
  return day.getTime();
}

export function toLocalInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const shortName = (name: string, max = 60): string =>
  name.length > max ? `${name.slice(0, max - 3).trim()}…` : name;
