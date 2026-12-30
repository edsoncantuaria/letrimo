import { type Page, expect, test } from '@playwright/test';
import { PASSWORD, uniqueEmail } from './support/app';

/** Sem preferência salva: este arquivo usa o `test` puro, sem o cookie das outras jornadas. */
const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const choose = (page: Page, code: 'EN' | 'PT' | 'ES'): Promise<void> =>
  page.getByRole('button', { name: code, exact: true }).click();

const CASES = [
  { code: 'PT', lang: 'pt-BR', heading: 'Cada notícia, em 30 segundos de roteiro.' },
  { code: 'ES', lang: 'es', heading: 'Cada noticia, en 30 segundos de guion.' },
] as const;

test('padrão é inglês, mesmo com navegador em pt-BR', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByRole('heading', { name: 'Every story, in a 30-second script.' }),
  ).toBeVisible();
  await expect(page.getByRole('group', { name: 'Language' })).toBeVisible();
});

test('trocar para pt-BR e es muda a interface e persiste após recarregar', async ({ page }) => {
  await page.goto('/');
  for (const { code, lang, heading } of CASES) {
    await choose(page, code);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
  await page.goto('/entrar');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await choose(page, 'EN');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('em 390 px o seletor cabe nas telas públicas, nos três idiomas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const code of ['EN', 'PT', 'ES'] as const) {
    await page.goto('/');
    await choose(page, code);
    await page.waitForLoadState('load');
    for (const path of ['/', '/entrar', '/criar-conta', '/recuperar', '/termos', '/privacidade']) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: code, exact: true })).toBeVisible();
      expect(await overflow(page), `${path} ${code}`).toBeLessThanOrEqual(0);
    }
  }
});

test('no app o idioma é trocado pelo menu da conta e as telas cabem em 390 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/criar-conta');
  await page.getByLabel('Your name').fill('Marina Duarte');
  await page.getByLabel('Email').fill(uniqueEmail('idioma'));
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.locator('#termos').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/pauta$/);
  await expect(page.getByText('No sources yet')).toBeVisible();

  await page.getByRole('button', { name: /^Account,/ }).click();
  await page.getByRole('menuitemradio', { name: 'ES' }).click();
  await expect(page.getByText('Todavía no hay fuentes')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  for (const path of ['/pauta', '/cabine', '/saida', '/planos']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
});
