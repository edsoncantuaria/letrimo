import { PASSWORD, expect, register, stub, test } from './support/app';

test.describe('cadastro, entrada e recuperação de senha', () => {
  test('valida o cadastro no cliente e mostra os erros ao lado dos campos', async ({ page }) => {
    await page.goto('/criar-conta');
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page.locator('.err').first()).toBeVisible();
    await page.getByLabel('Seu nome').fill('Ana');
    await page.getByLabel('E-mail').fill('sem-arroba');
    await page.getByLabel('Senha', { exact: true }).fill('curta');
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(
      page
        .locator('#email ~ .err, .err')
        .filter({ hasText: /e-mail/i })
        .first(),
    ).toBeVisible();
    await expect(page).toHaveURL(/criar-conta/);
  });

  test('cria conta, sai, entra de novo e rejeita senha errada', async ({ page }) => {
    const email = await register(page, 'ciclo');
    await page.getByRole('button', { name: /Conta,/ }).click();
    await page.getByRole('menuitem', { name: /Sair/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/entrar');

    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha', { exact: true }).fill('senha-errada-123456');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/cabine$/);
  });

  test('rotas do app mandam quem não entrou para o login', async ({ page }) => {
    await page.goto('/cabine');
    await expect(page).toHaveURL(/\/entrar\?voltar=/);
  });

  test('recupera a senha por e-mail de uso único', async ({ page }) => {
    const email = await register(page, 'reset');
    await page.context().clearCookies({ name: 'letrimo_session' });
    await page.goto('/recuperar');
    await page.getByLabel('E-mail').fill(email);
    await page.getByRole('button', { name: /Enviar/ }).click();
    await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible();

    await expect
      .poll(async () => (await stub.emails()).filter((m) => m.to.includes(email)).length)
      .toBeGreaterThan(0);
    const mail = (await stub.emails()).filter((m) => m.to.includes(email)).at(-1)!;
    const link = /https?:\/\/[^\s"<]+nova-senha[^\s"<]*/.exec(mail.text)?.[0];
    expect(link).toBeTruthy();
    const path = link!.replace(/^https?:\/\/[^/]+/, '');

    await page.goto(path);
    await page.getByLabel('Senha nova').fill('outra-senha-longa-e2e-88');
    await page.getByLabel('Repita a senha').fill('outra-senha-longa-e2e-88');
    await page.getByRole('button', { name: /Salvar|Redefinir|Trocar/ }).click();
    await expect(page).toHaveURL(/\/(entrar|pauta)/);

    await page.goto(path);
    await page.getByLabel('Senha nova').fill('mais-uma-senha-longa-99');
    await page.getByLabel('Repita a senha').fill('mais-uma-senha-longa-99');
    await page.getByRole('button', { name: /Salvar|Redefinir|Trocar/ }).click();
    await expect(page.getByRole('alert')).toBeVisible();
  });
});
