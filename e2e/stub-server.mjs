// Servidor de dublês para os testes e as capturas: feeds, IA, Telegram, pagamento e caixa de e-mail.
import { createServer } from 'node:http';
import { feedNames, feedXml } from './support/feeds.mjs';
import { startSmtp } from './support/mail.mjs';
import { createProviders } from './support/provider-stubs.mjs';

const PORT = Number(process.env.STUB_PORT ?? 28791);
const SMTP_PORT = Number(process.env.STUB_SMTP_PORT ?? 28792);
const WEBHOOK_SECRET = process.env.STUB_MP_SECRET ?? 'e2e-mp-secret';
const HOST = `http://127.0.0.1:${PORT}`;

const state = { aiCalls: [], messages: [], preferences: [], telegramFail: false };
const inbox = [];
const providers = createProviders({ stubUrl: HOST, webhookSecret: WEBHOOK_SECRET, state });
await startSmtp(SMTP_PORT, inbox);

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'content-type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', HOST);
  const path = url.pathname;
  try {
    if (path === '/_health') return send(res, 200, { ok: true });
    if (path === '/_emails') return send(res, 200, inbox);
    if (path === '/_state' && req.method === 'GET') return send(res, 200, state);
    if (path === '/_state' && req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      Object.assign(state, JSON.parse(body || '{}'));
      return send(res, 200, state);
    }
    const feed = /^\/feed\/(\w+)\.xml$/.exec(path)?.[1];
    if (feed === 'fora') return send(res, 503, 'indisponível', 'text/plain');
    if (feed && feedNames().includes(feed))
      return send(res, 200, feedXml(feed, HOST), 'application/rss+xml');
    if (path === '/ia/chat/completions') return await providers.ia(req, res);
    const method = /^\/telegram\/bot[^/]+\/(\w+)$/.exec(path)?.[1];
    if (method) return await providers.telegram(req, res, method);
    if (path === '/mp/checkout/preferences') return await providers.preference(req, res);
    const page = /^\/mp\/pagar\/([\w-]+)$/.exec(path)?.[1];
    if (page)
      return req.method === 'POST'
        ? await providers.pay(req, res, page)
        : providers.payPage(res, page);
    const paid = /^\/mp\/v1\/payments\/([\w-]+)$/.exec(path)?.[1];
    if (paid) return providers.payment(res, paid);
    send(res, 404, { erro: 'sem rota no dublê' });
  } catch (error) {
    send(res, 500, { erro: String(error) });
  }
}).listen(PORT, '127.0.0.1', () => console.warn(`dublês em ${HOST} (SMTP ${SMTP_PORT})`));
