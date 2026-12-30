import { readFileSync } from 'node:fs';
import {
  addSource,
  expect,
  PASSWORD,
  register,
  stub,
  test,
  usePortuguese,
  watchPage,
} from './support/app';

/** Jornada completa com dado criado no fluxo: fonte -> item -> roteiro -> revisão -> saída ->
    exportação -> reentrar -> isolamento -> exclusão da conta. */
test('jornada: pauta a cabine a saída, agendamento remarcado e cancelado, exportação, reentrar e excluir', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  const seen = watchPage(page);

  // Conta nova e onboarding vazio guiado: o estado vazio chama a ação.
  const email = await register(page, 'jornada');
  await expect(page.getByText('Nenhuma fonte ainda')).toBeVisible();
  await addSource(page, 'Gazeta da Jornada — Cidades');
  await expect(page.getByText('1 fonte cadastrada', { exact: true })).toBeVisible();

  // Coleta sob demanda traz o item para a Cabine.
  await page.getByRole('button', { name: /Ações da fonte Gazeta/ }).click();
  await page.getByRole('menuitem', { name: 'Coletar agora' }).click();
  await expect(page.getByText(/notícia/).first()).toBeVisible();
  await page.goto('/cabine');
  await page
    .getByRole('button', { name: /ciclovia/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Gerar roteiro' }).click();
  await expect(page.getByRole('button', { name: 'Enviar para revisão' })).toBeVisible();

  // Revisão: edita a frase com lacuna e preenche o ponto ausente antes de aprovar.
  await page.getByRole('button', { name: 'Mais ações do roteiro' }).click();
  await page.getByRole('menuitem', { name: 'Editar frases' }).click();
  const frase = page.locator('.edit-wrap textarea').nth(3);
  await frase.fill(
    'A prefeitura confirma a entrega da ciclovia para o segundo semestre do ano que vem.',
  );
  await page.getByRole('button', { name: 'Salvar edição' }).click();
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await page.getByRole('button', { name: 'Aprovar roteiro' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Ir para a Saída' }).click();

  // Saída: canal conectado, envio agendado, remarcado e cancelado.
  await page.getByRole('button', { name: 'Conectar canal' }).click();
  await page.locator('#canal-in').fill('@jornada_e2e');
  await page.getByRole('dialog').getByRole('button', { name: 'Conectar canal' }).click();
  await expect(page.getByText('@jornada_e2e').first()).toBeVisible();

  await page.getByRole('button', { name: 'Agendar', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await dialogo.locator('#quando').click();
  await dialogo.getByRole('button', { name: 'Próximo mês' }).click();
  await dialogo.locator('.cal-day').filter({ hasText: /^10$/ }).click();
  await dialogo.getByRole('button', { name: 'Pronto' }).click();
  await dialogo.getByRole('button', { name: 'Agendar', exact: true }).click();
  await expect(page.getByText('Envio agendado.')).toBeVisible();
  await expect(page.getByText(/Agendado para/).first()).toBeVisible();

  await page.getByRole('button', { name: /Mais ações de/ }).click();
  await page.getByRole('menuitem', { name: 'Reagendar' }).click();
  await dialogo.locator('#quando').click();
  await dialogo.getByRole('button', { name: 'Próximo mês' }).click();
  await dialogo.locator('.cal-day').filter({ hasText: /^15$/ }).click();
  await dialogo.getByRole('button', { name: 'Pronto' }).click();
  await dialogo.getByRole('button', { name: 'Agendar', exact: true }).click();
  await expect(page.getByText(/Agendado para/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Cancelar agendamento' }).click();
  const confirmar = page.getByRole('alertdialog');
  await confirmar.getByRole('button', { name: 'Cancelar agendamento' }).click();
  await expect(page.getByText('Agendamento cancelado.')).toBeVisible();

  // Envio na hora + histórico com mensagem entregue no dublê do Telegram.
  await page.getByRole('button', { name: 'Enviar agora' }).click();
  await expect(page.getByText(/Enviado para @jornada_e2e/)).toBeVisible();
  expect((await stub.state()).messages.length).toBeGreaterThan(0);

  // Exportação Markdown e CSV: com fonte citada e sem segredo.
  const md = page.waitForEvent('download');
  await page.getByRole('link', { name: /Baixar Markdown/ }).click();
  const mdFile = await md;
  const mdText = await mdFile.path().then((p) => readFileSync(p!, 'utf8'));
  expect(mdText).toContain('Gazeta da Jornada');
  expect(mdText).not.toMatch(/\b(token|senha|secret|bearer)\b/i);

  const csv = page.waitForEvent('download');
  await page.getByRole('link', { name: /Baixar CSV/ }).click();
  const csvFile = await csv;
  const csvText = await csvFile.path().then((p) => readFileSync(p!, 'utf8'));
  expect(csvText).toContain('Gazeta da Jornada');
  expect(csvText).not.toMatch(/\b(token|senha|secret|bearer)\b/i);

  // Sair e entrar de novo: o dado criado no fluxo persiste.
  await page.getByRole('button', { name: /Conta,/ }).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/cabine$/);
  await page.goto('/saida');
  await page.getByRole('tab', { name: /Histórico/ }).click();
  await expect(page.getByText(/ciclovia/i).first()).toBeVisible();

  // Isolamento: outra conta não vê nada da primeira, nem na UI nem na API.
  const other = await browser.newContext({ extraHTTPHeaders: { 'cf-connecting-ip': '10.99.8.8' } });
  await usePortuguese(other);
  const guest = await other.newPage();
  const guestEmail = await register(guest, 'outra');
  await guest.goto('/cabine');
  await expect(guest.getByText(/ciclovia/i)).toHaveCount(0);
  const lista = await guest.request.get('/api/noticias');
  expect(await lista.json()).toMatchObject({ itens: [] });
  await guest.goto('/saida');
  await expect(guest.getByText(/ciclovia/i)).toHaveCount(0);
  await other.close();

  // Exclusão da conta: some o dado, morre a sessão, o e-mail volta a ficar livre.
  await page.getByRole('button', { name: /Conta,/ }).click();
  await page.getByRole('menuitem', { name: 'Excluir conta' }).click();
  const excluir = page.getByRole('alertdialog');
  await excluir.getByRole('button', { name: 'Excluir conta' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();

  // O 401 do login com a conta recém-excluída é a falha visível esperada; nada mais pode falhar.
  const inesperado = seen.errors.filter((error) => !error.includes('401'));
  expect(inesperado).toEqual([]);
  expect(seen.external).toEqual([]);
  expect(guestEmail).toBeTruthy();
});
