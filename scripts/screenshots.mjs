// Gera capturas determinísticas em capturas/<tela>-<largura>.png nas 4 larguras obrigatórias,
// subindo o próprio servidor local com dublês (zero rede externa, zero segredo).
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { APP_URL, STUB_PORT, STUB_URL, wranglerArgs } from './e2e-env.mjs';

const WIDTHS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
];

const BAD_TEXT = /\b(lorem ipsum|undefined|NaN)\b|\[object Object\]/i;
const ORIGIN = { origin: APP_URL };
const EMAIL = 'capturas@letrimo.test';
const PASS = 'senha-capturas-2026';

async function waitForUrl(url, timeoutMs = 120_000) {
  const limit = Date.now() + timeoutMs;
  while (Date.now() < limit) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // servidor ainda inicializando
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Tempo esgotado aguardando ${url}`);
}

async function seedDemoFlow(page) {
  await page.goto(`${APP_URL}/criar-conta`);
  await page.getByLabel('Seu nome').fill('Marina Duarte');
  await page.getByLabel('E-mail').fill(EMAIL);
  await page.getByLabel('Senha', { exact: true }).fill(PASS);
  await page.locator('#termos').check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.waitForURL(/\/pauta$/);

  const feeds = [
    ['Gazeta do Vale — Cidades', `${STUB_URL}/feed/cidades.xml`],
    ['Portal Horizonte — Tecnologia', `${STUB_URL}/feed/tecnologia.xml`],
    ['Portal Horizonte — Cultura', `${STUB_URL}/feed/cultura.xml`],
  ];
  for (const [nome, url] of feeds) {
    const res = await page.request.post(`${APP_URL}/api/fontes`, {
      headers: ORIGIN,
      data: { nome, url, cadaMinutos: 60 },
    });
    if (!res.ok()) throw new Error(`Falha ao cadastrar fonte ${nome}: ${res.status()}`);
  }

  const list = await (await page.request.get(`${APP_URL}/api/noticias`)).json();
  const [first, second, third] = list.itens;

  // Primeira notícia: roteiro em revisão (mostra teleprompter + lacuna + barra de aprovação)
  await page.request.post(`${APP_URL}/api/noticias/${first.id}/roteiro`, { headers: ORIGIN });
  await page.request.post(`${APP_URL}/api/noticias/${first.id}/revisao`, { headers: ORIGIN });

  // Segunda notícia: aprovada e pronta na Saída
  await page.request.post(`${APP_URL}/api/noticias/${second.id}/roteiro`, { headers: ORIGIN });
  await page.request.post(`${APP_URL}/api/noticias/${second.id}/revisao`, { headers: ORIGIN });
  await page.request.post(`${APP_URL}/api/noticias/${second.id}/aprovar`, { headers: ORIGIN });

  // Terceira notícia: aprovada e enviada ao canal Telegram
  await page.request.post(`${APP_URL}/api/noticias/${third.id}/roteiro`, { headers: ORIGIN });
  await page.request.post(`${APP_URL}/api/noticias/${third.id}/revisao`, { headers: ORIGIN });
  await page.request.post(`${APP_URL}/api/noticias/${third.id}/aprovar`, { headers: ORIGIN });

  await page.request.put(`${APP_URL}/api/canal`, {
    headers: ORIGIN,
    data: { canal: '@redacao_vale' },
  });

  const saida = await (await page.request.get(`${APP_URL}/api/saida`)).json();
  const toSend = (saida.fila ?? []).find((item) => item.noticiaId === third.id);
  if (toSend) {
    await page.request.post(`${APP_URL}/api/saida/${toSend.id}/enviar`, { headers: ORIGIN });
  }

  // Pagamento de plano (metade agora) para capturar a tela de recibo
  await page.goto(`${APP_URL}/planos`);
  await page.getByLabel(/Redação/).check();
  await page.getByLabel(/Metade agora/).check();
  await page.getByRole('button', { name: /^Pagar R\$/ }).click();
  await page.getByRole('button', { name: 'Continuar para o pagamento' }).click();
  await page.getByRole('button', { name: 'Pagar', exact: true }).click();
  await page.waitForURL(/\/recibo\/2026-\d{6}/);
  return new URL(page.url()).pathname;
}

async function captureScreen(page, name, width) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(250);
  const bodyText = await page.evaluate(() => document.body.innerText);
  if (BAD_TEXT.test(bodyText)) {
    throw new Error(`Texto inválido detectado em ${name} (${width}px)`);
  }
  await page.screenshot({ path: `capturas/${name}-${width}.png` });
}

mkdirSync('capturas', { recursive: true });
execSync('npm run e2e:prepare', { stdio: 'inherit' });

const stubProc = spawn('node', ['e2e/stub-server.mjs'], {
  env: { ...process.env, STUB_PORT: String(STUB_PORT) },
  stdio: 'ignore',
  detached: true,
});
const appProc = spawn('npx', wranglerArgs(), {
  env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
  stdio: 'ignore',
  detached: true,
});

function stopTree(proc) {
  if (!proc.pid) return;
  try {
    process.kill(-proc.pid, 'SIGTERM');
  } catch {
    // processo já encerrado
  }
}

try {
  await waitForUrl(`${STUB_URL}/_health`);
  await waitForUrl(`${APP_URL}/entrar`);

  const browser = await chromium.launch();
  try {
    // As capturas seguem em pt-BR (os seletores abaixo usam esses textos).
    const portuguese = [{ name: 'letrimo_lang', value: 'pt-BR', url: APP_URL }];
    const setupCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: 'pt-BR',
      reducedMotion: 'reduce',
    });
    await setupCtx.addCookies(portuguese);
    const setupPage = await setupCtx.newPage();
    const receiptPath = await seedDemoFlow(setupPage);
    const storageState = await setupCtx.storageState();
    await setupCtx.close();

    const publicScreens = [
      ['landing', '/'],
      ['entrar', '/entrar'],
    ];
    const appScreens = [
      ['pauta', '/pauta'],
      ['cabine', '/cabine'],
      ['saida', '/saida'],
      ['planos', '/planos'],
      ['recibo', receiptPath],
    ];

    for (const vp of WIDTHS) {
      const pubCtx = await browser.newContext({
        viewport: vp,
        locale: 'pt-BR',
        reducedMotion: 'reduce',
      });
      await pubCtx.addCookies(portuguese);
      const pubPage = await pubCtx.newPage();
      for (const [name, path] of publicScreens) {
        await pubPage.goto(`${APP_URL}${path}`);
        await captureScreen(pubPage, name, vp.width);
      }
      await pubCtx.close();

      const appCtx = await browser.newContext({
        viewport: vp,
        locale: 'pt-BR',
        reducedMotion: 'reduce',
        storageState,
      });
      const appPage = await appCtx.newPage();
      for (const [name, path] of appScreens) {
        await appPage.goto(`${APP_URL}${path}`);
        await captureScreen(appPage, name, vp.width);
      }
      await appCtx.close();
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(`Capturas gravadas em capturas/ (${WIDTHS.length * 7} arquivos).\n`);
} finally {
  stopTree(appProc);
  stopTree(stubProc);
  await new Promise((r) => setTimeout(r, 500));
}
