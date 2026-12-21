// Configuração compartilhada pelos testes e pelas capturas: portas e variáveis do Worker apontando para os dublês.
export const APP_PORT = 18788;
export const STUB_PORT = 28791;
export const SMTP_PORT = 28792;
export const APP_URL = `http://127.0.0.1:${APP_PORT}`;
export const STUB_URL = `http://127.0.0.1:${STUB_PORT}`;

const VARS = {
  APP_URL,
  OPENROUTER_API_KEY: 'chave-e2e',
  OPENROUTER_MODEL: 'e2e/modelo',
  OPENROUTER_API_BASE: `${STUB_URL}/ia`,
  TELEGRAM_BOT_TOKEN: 'bot-e2e',
  TELEGRAM_API_BASE: `${STUB_URL}/telegram`,
  MERCADOPAGO_ACCESS_TOKEN: 'mp-e2e',
  MERCADOPAGO_WEBHOOK_SECRET: 'e2e-mp-secret',
  MERCADOPAGO_API_BASE: `${STUB_URL}/mp`,
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: String(SMTP_PORT),
  SMTP_SECURE: 'none',
  SMTP_FROM: 'Letrimo <nao-responda@letrimo.test>',
  FEED_ALLOW_PRIVATE: '1',
};

export const wranglerArgs = () => [
  'wrangler',
  'dev',
  '--local',
  '--port',
  String(APP_PORT),
  '--persist-to',
  '.wrangler/e2e',
  ...Object.entries(VARS).flatMap(([key, value]) => ['--var', `${key}:${value}`]),
];

export const wranglerCommand = () =>
  `npx ${wranglerArgs()
    .map((a) => `'${a}'`)
    .join(' ')}`;
