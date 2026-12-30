import { addSource, expect, register, stub, test, usePortuguese, watchPage } from './support/app';

test('cadastro → fonte → roteiro → aprovação → Telegram → histórico → plano pago → recibo', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const seen = watchPage(page);
  await register(page, 'fluxo');

  // Pauta: fonte com coleta real contra o feed de teste.
  await addSource(page, 'Gazeta do Vale — Cidades');
  await expect(page.getByText('3 notícias', { exact: true })).toBeVisible();
  await expect(page.getByText('1 fonte cadastrada', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /fontes no plano/i })).toHaveCount(0);

  // Drawer "Como o roteiro é escrito" sob demanda a partir do ⓘ.
  await page.getByRole('button', { name: 'Como o roteiro é escrito' }).click();
  const rulesDialog = page.getByRole('dialog');
  await expect(
    rulesDialog.getByRole('heading', { name: 'Como o roteiro é escrito' }),
  ).toBeVisible();
  await rulesDialog.getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(rulesDialog).toBeHidden();

  // Cabine: gerar, revisar e aprovar com lacuna pendente (pede confirmação).
  await page.getByRole('link', { name: 'Cabine', exact: true }).click();
  await page
    .getByRole('button', { name: /ciclovia/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Gerar roteiro' }).click();
  await expect(page.getByRole('button', { name: 'Enviar para revisão' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar frases', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Gerar de novo', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mais ações do roteiro' }).click();
  await expect(page.getByRole('menuitem', { name: 'Editar frases' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Gerar de novo' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await page.getByRole('button', { name: 'Aprovar roteiro' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Aprovar mesmo assim' }).click();
  await expect(page.getByRole('link', { name: 'Ir para a Saída' })).toBeVisible();

  // Saída: conecta o canal e envia.
  await page.getByRole('link', { name: 'Saída', exact: true }).click();
  await page.getByRole('button', { name: 'Conectar canal' }).click();
  await page.locator('#canal-in').fill('@letrimo_e2e');
  await page.getByRole('dialog').getByRole('button', { name: 'Conectar canal' }).click();
  await expect(page.getByText('@letrimo_e2e').first()).toBeVisible();
  await page.getByRole('button', { name: 'Enviar agora' }).first().click();
  await page.getByRole('tab', { name: /Histórico/ }).click();
  await expect(page.getByText(/ciclovia/i).first()).toBeVisible();
  expect((await stub.state()).messages.length).toBeGreaterThan(0);

  // Planos: checkout colapsado até escolher plano; metade agora, resto depois.
  await page.getByRole('button', { name: /Conta,/ }).click();
  await page.getByRole('menuitem', { name: 'Plano e cobrança' }).click();
  await expect(page.getByRole('heading', { name: 'Como pagar' })).toHaveCount(0);
  await page.getByLabel(/Redação/).check();
  await expect(page.getByRole('heading', { name: 'Como pagar' })).toBeVisible();
  await page.getByLabel(/Metade agora/).check();
  // Checkout de teste: o aviso abre antes; Cancelar não inicia pagamento.
  const payCalls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/plano/pagar') && payCalls.push(r.url()));
  const demo = page.getByRole('dialog', { name: 'Pagamento de demonstração' });
  await page.getByRole('button', { name: /^Pagar R\$/ }).click();
  await expect(demo).toBeVisible();
  await expect(demo).toContainText('5031 4332 1540 6351');
  await demo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(demo).toBeHidden();
  expect(payCalls).toEqual([]);
  await page.getByRole('button', { name: /^Pagar R\$/ }).click();
  await demo.getByRole('button', { name: 'Continuar para o pagamento' }).click();
  await page.getByRole('button', { name: 'Pagar', exact: true }).click();
  await expect(page).toHaveURL(/\/recibo\/2026-\d{6}/);
  await expect(page.getByRole('heading', { name: /Recibo 2026-\d{6}/ })).toBeVisible();

  // Saldo da metade restante: segundo pagamento pelo mesmo checkout.
  await page.getByRole('button', { name: /Pagar saldo de/ }).click();
  await demo.getByRole('button', { name: 'Continuar para o pagamento' }).click();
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
  await usePortuguese(other);
  const guest = await other.newPage();
  await register(guest, 'intrusa');
  await guest.goto('/cabine');
  await expect(guest.getByText(/ciclovia/i)).toHaveCount(0);
  await other.close();
});

test('clean UX: badge de cota perto do limite, sem lacunas junto ao título e checkout em drawer no mobile', async ({
  page,
}) => {
  await register(page, 'cleanux');
  await addSource(page, 'Gazeta — Cidades');
  await expect(page.getByRole('link', { name: /fontes no plano/i })).toHaveCount(0);

  // Adiciona segunda fonte (2 de 3 no teste → perto do limite, badge clicável aparece).
  await addSource(page, 'Portal — Tech', 'tecnologia');
  const quotaBadge = page.getByRole('link', { name: /2 de 3 fontes no plano/i });
  await expect(quotaBadge).toBeVisible();

  // Cabine: notícia sem lacunas exibe badge "Sem lacunas" + ⓘ junto ao título (sem faixa permanente),
  // e "Editar frases" abre pelo menu "…".
  await page.goto('/cabine');
  await page.getByRole('button', { name: /metrô/i }).first().click();
  await page.getByRole('button', { name: 'Gerar roteiro' }).click();
  await expect(page.locator('.stage-head').getByText('Sem lacunas', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Conferência sem lacunas' })).toBeVisible();
  await expect(page.locator('.review-note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mais ações do roteiro' }).click();
  await page.getByRole('menuitem', { name: 'Editar frases' }).click();
  await expect(page.getByRole('button', { name: 'Salvar edição' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  // Mobile: Planos abre checkout em drawer/dialog ao selecionar plano.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/planos');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByLabel(/Redação/).check();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Como pagar' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await drawer.getByRole('button', { name: 'Fechar pagamento' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expect(page.getByRole('button', { name: /Continuar pagamento/ })).toBeVisible();
});
