import { addSource, expect, register, stub, test, watchPage } from './support/app';

test('cadastro → fonte → roteiro → aprovação → Telegram → histórico → plano pago → recibo', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const seen = watchPage(page);
  await register(page, 'fluxo');

  // Pauta: fonte com coleta real contra o feed de teste.
  await addSource(page, 'Gazeta do Vale — Cidades');
  await expect(page.getByText('3 notícias', { exact: true })).toBeVisible();

  // Cabine: gerar, revisar e aprovar com lacuna pendente (pede confirmação).
  await page.getByRole('link', { name: 'Cabine', exact: true }).click();
  await page
    .getByRole('button', { name: /ciclovia/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Gerar roteiro' }).click();
  await expect(page.getByRole('button', { name: 'Enviar para revisão' })).toBeVisible();
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await page.getByRole('button', { name: 'Aprovar roteiro' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Aprovar mesmo assim' }).click();
  await expect(page.getByRole('link', { name: 'Ir para a Saída' })).toBeVisible();

  // Saída: conecta o canal e envia.
  await page.getByRole('link', { name: 'Saída', exact: true }).click();
  await page.getByRole('button', { name: 'Conectar canal' }).click();
  await page.locator('#canal-in').fill('@vozin_e2e');
  await page.getByRole('dialog').getByRole('button', { name: 'Conectar canal' }).click();
  await expect(page.getByText('@vozin_e2e').first()).toBeVisible();
  await page.getByRole('button', { name: 'Enviar agora' }).first().click();
  await page.getByRole('tab', { name: /Histórico/ }).click();
  await expect(page.getByText(/ciclovia/i).first()).toBeVisible();
  expect((await stub.state()).messages.length).toBeGreaterThan(0);

  // Planos: metade agora, resto depois, via checkout hospedado do dublê.
  await page.getByRole('button', { name: /Minha conta/ }).click();
  await page.getByRole('menuitem', { name: 'Plano e cobrança' }).click();
  await page.getByLabel(/Metade agora/).check();
  await page.getByRole('button', { name: /^Pagar R\$/ }).click();
  await page.getByRole('button', { name: 'Pagar', exact: true }).click();
  await expect(page).toHaveURL(/\/recibo\/2026-\d{6}/);
  await expect(page.getByRole('heading', { name: /Recibo 2026-\d{6}/ })).toBeVisible();

  // Saldo da metade restante: segundo pagamento pelo mesmo checkout.
  await page.getByRole('button', { name: /Pagar saldo de/ }).click();
  await page.getByRole('button', { name: 'Pagar', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Recibo 2026-\d{6}/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Pagar saldo de/ })).toHaveCount(0);

  expect(seen.external).toEqual([]);
  expect(seen.errors).toEqual([]);
});

test('uma conta não enxerga as notícias de outra', async ({ page, browser }) => {
  await register(page, 'dona');
  await addSource(page, 'Fonte privada');
  const other = await browser.newContext({ extraHTTPHeaders: { 'cf-connecting-ip': '10.99.9.9' } });
  const guest = await other.newPage();
  await register(guest, 'intrusa');
  await guest.goto('/cabine');
  await expect(guest.getByText(/ciclovia/i)).toHaveCount(0);
  await other.close();
});
