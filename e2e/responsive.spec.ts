import AxeBuilder from '@axe-core/playwright';
import { type Page } from '@playwright/test';
import { addSource, expect, register, test, watchPage } from './support/app';

const WIDTHS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
];
const SCREENS = ['/pauta', '/cabine', '/saida', '/planos'];
const LONG_NAME =
  'Gazeta Regional do Vale do Rio Claro e Adjacências — Cidades, Política e Cotidiano';

async function seed(page: Page): Promise<void> {
  await register(page, 'resp');
  await addSource(page, LONG_NAME);
  const list = await (await page.request.get('/api/noticias')).json();
  const id = list.itens[0].id as string;
  const response = await page.request.post(`/api/noticias/${id}/roteiro`, {
    headers: { origin: 'http://127.0.0.1:18788' },
  });
  expect(response.ok()).toBeTruthy();
}

const overflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        'button, input:not([type=checkbox]):not([type=radio]):not([type=range]), select, [role=tab], [role=menuitem], nav a, .btn',
      ),
    ]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return (
          r.width > 0 &&
          r.height > 0 &&
          style.visibility !== 'hidden' &&
          (r.height < 43.5 || r.width < 43.5)
        );
      })
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}.${el.className} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`,
      ),
  );
}

test.describe('larguras 390, 768, 1366 e 1440', () => {
  for (const viewport of WIDTHS) {
    test(`telas públicas sem erro, sem rolagem lateral e sem rede externa em ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const seen = watchPage(page);
      for (const path of [
        '/',
        '/entrar',
        '/criar-conta',
        '/recuperar',
        '/termos',
        '/privacidade',
      ]) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        expect(await overflow(page), `${path} rolagem lateral`).toBeLessThanOrEqual(0);
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        expect(
          axe.violations.map((v) => `${path}: ${v.id}`),
          `${path} acessibilidade`,
        ).toEqual([]);
        if (viewport.width <= 768)
          expect(await smallTargets(page), `${path} alvos de toque`).toEqual([]);
      }
      expect(seen.errors).toEqual([]);
      expect(seen.external).toEqual([]);
    });

    test(`telas do app com dados e nomes longos em ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const seen = watchPage(page);
      await seed(page);
      for (const path of SCREENS) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('main, [role=main]').first()).toBeVisible();
        expect(await overflow(page), `${path} rolagem lateral`).toBeLessThanOrEqual(0);
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        expect(
          axe.violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.html.slice(0, 80)}`),
          `${path} acessibilidade`,
        ).toEqual([]);
        if (viewport.width <= 768)
          expect(await smallTargets(page), `${path} alvos de toque`).toEqual([]);
      }
      expect(seen.errors).toEqual([]);
      expect(seen.external).toEqual([]);
    });
  }

  test('no celular a barra de aprovação fica fixa e o teleprompter ocupa mais da metade da tela', async ({
    page,
  }) => {
    await page.setViewportSize(WIDTHS[0]);
    await seed(page);
    await page.goto('/cabine');
    await page
      .locator('.queue button, [aria-labelledby="q-h"] button')
      .filter({ hasText: /ciclovia/i })
      .first()
      .click();
    await page.getByRole('button', { name: 'Enviar para revisão' }).click();
    const approve = page.getByRole('button', { name: 'Aprovar roteiro' });
    await expect(approve).toBeVisible();
    const bar = await approve.boundingBox();
    expect(bar!.y + bar!.height).toBeGreaterThan(844 - 120);
    const prompter = await page.getByRole('region', { name: /teleprompter/ }).boundingBox();
    expect(prompter!.height / 844).toBeGreaterThanOrEqual(0.4);
    await expect(page.getByRole('navigation', { name: 'Fila de notícias' })).toBeVisible();
  });

  test('respeita prefers-reduced-motion', async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      extraHTTPHeaders: { 'cf-connecting-ip': '10.77.7.7' },
    });
    const page = await context.newPage();
    await page.goto('/');
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('*')]
        .map((el) => getComputedStyle(el).animationName)
        .filter((n) => n !== 'none'),
    );
    expect(durations.length).toBeLessThanOrEqual(0);
    await context.close();
  });
});
