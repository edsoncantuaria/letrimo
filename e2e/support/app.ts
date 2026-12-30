import {
  type BrowserContext,
  type Page,
  type TestInfo,
  expect,
  test as base,
} from '@playwright/test';

import { APP_URL } from '../../scripts/e2e-env.mjs';

const STUB = 'http://127.0.0.1:28791';

/** As jornadas verificam os textos em pt-BR: a preferência vai salva antes da primeira página. */
export const usePortuguese = (context: BrowserContext): Promise<void> =>
  context.addCookies([{ name: 'letrimo_lang', value: 'pt-BR', url: APP_URL }]);
let counter = 0;

/** Cada teste ganha um IP próprio: o limite de cadastro é por IP e não pode vazar entre testes. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await usePortuguese(context);
    await use(context);
  },
  // eslint-disable-next-line no-empty-pattern
  extraHTTPHeaders: async ({}, use, info: TestInfo) => {
    counter += 1;
    await use({
      'cf-connecting-ip': `10.${info.workerIndex}.${Math.floor(counter / 250)}.${(counter % 250) + 1}`,
    });
  },
});
export { expect };

export const PASSWORD = 'senha-longa-e2e-77';

export const uniqueEmail = (tag: string): string =>
  `${tag}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@exemplo.test`;

export async function register(page: Page, tag = 'pessoa'): Promise<string> {
  const email = uniqueEmail(tag);
  await page.goto('/criar-conta');
  await page.getByLabel('Seu nome').fill('Marina Duarte');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.locator('#termos').check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/\/pauta$/);
  return email;
}

export async function addSource(page: Page, nome: string, feed = 'cidades'): Promise<void> {
  await page.getByRole('button', { name: 'Adicionar fonte' }).first().click();
  await page.getByLabel('Nome da fonte').fill(nome);
  await page.getByLabel('Endereço do feed RSS').fill(`${STUB}/feed/${feed}.xml`);
  await page.getByRole('button', { name: 'Adicionar e testar' }).click();
  await expect(page.getByText(nome).first()).toBeVisible();
}

export const stub = {
  emails: async (): Promise<{ to: string; text: string }[]> =>
    (await fetch(`${STUB}/_emails`)).json() as Promise<{ to: string; text: string }[]>,
  state: async (): Promise<{ messages: { text?: string }[] }> =>
    (await fetch(`${STUB}/_state`)).json() as Promise<{ messages: { text?: string }[] }>,
};

/** Falha o teste se a página escrever erro no console ou chamar outro host. */
export function watchPage(page: Page): { errors: string[]; external: string[] } {
  const seen = { errors: [] as string[], external: [] as string[] };
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text()));
  page.on('pageerror', (e) => seen.errors.push(e.message));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol.startsWith('http'))
      seen.external.push(r.url());
  });
  return seen;
}
