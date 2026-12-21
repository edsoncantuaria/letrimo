import { createHmac } from 'node:crypto';

const json = (res, data, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
};
const readJson = async (req) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
};

/** Resposta de roteiro derivada do texto recebido, no mesmo formato que o prompt pede. */
export function fakeScript(userMessage) {
  const title = /Título: (.*)/.exec(userMessage)?.[1] ?? 'Notícia';
  const text = userMessage.split('Texto da notícia:\n')[1] ?? '';
  const sentences = (text.match(/[^.]+\./g) ?? []).map((s) => s.trim());
  const gapAt = /não informa|não divulgou|não traz|não foi divulgad|não informou/.test(text)
    ? 3
    : -1;
  const frases = [0, 1, 2, 3].map((i) =>
    i === gapAt
      ? 'O dado que falta é [[não informado]] pela fonte.'
      : (sentences[i] ?? `${title}.`).slice(0, 220),
  );
  return {
    resumo: sentences.slice(0, 2).join(' ').slice(0, 300) || title,
    frases,
    hashtags: ['Notícias', 'Letrimo'],
    lacunas: gapAt >= 0 ? ['Informação que a matéria não traz'] : [],
  };
}

const chatId = (handle) =>
  -1_000_000_000_000 - [...handle].reduce((sum, c) => sum + c.charCodeAt(0), 0);

export function createProviders({ stubUrl, webhookSecret, state }) {
  const preferences = new Map();
  const payments = new Map();

  const ia = async (req, res) => {
    const body = await readJson(req);
    const user = body.messages?.find((m) => m.role === 'user')?.content ?? '';
    state.aiCalls.push(body.model);
    json(res, { choices: [{ message: { content: JSON.stringify(fakeScript(user)) } }] });
  };

  const telegram = async (req, res, method) => {
    const body = await readJson(req);
    if (method === 'getMe') return json(res, { ok: true, result: { id: 777, is_bot: true } });
    if (method === 'getChat') {
      if (/inexistente/.test(body.chat_id))
        return json(res, { ok: false, description: 'Bad Request: chat not found' }, 400);
      return json(res, {
        ok: true,
        result: { id: chatId(body.chat_id), type: 'channel', title: String(body.chat_id).slice(1) },
      });
    }
    if (method === 'getChatMember')
      return json(res, {
        ok: true,
        result: {
          status: /sem_admin/.test(String(body.chat_id)) ? 'member' : 'administrator',
          can_post_messages: true,
        },
      });
    if (method === 'sendMessage') {
      if (state.telegramFail)
        return json(
          res,
          { ok: false, description: 'Forbidden: bot was kicked from the channel chat' },
          403,
        );
      state.messages.push(body);
      return json(res, { ok: true, result: { message_id: 4800 + state.messages.length } });
    }
    return json(res, { ok: false, description: 'método desconhecido' }, 404);
  };

  const preference = async (req, res) => {
    const body = await readJson(req);
    const id = `pref-${preferences.size + 1}`;
    preferences.set(id, body);
    state.preferences.push(body);
    json(res, { id, init_point: `${stubUrl}/mp/pagar/${id}` });
  };

  const payPage = (res, id) => {
    const body = preferences.get(id);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(
      `<!doctype html><html lang="pt-BR"><body><h1>Checkout simulado</h1><p>${body?.items?.[0]?.title ?? ''} — R$ ${body?.items?.[0]?.unit_price ?? ''}</p><form method="post"><button type="submit">Pagar</button></form></body></html>`,
    );
  };

  const pay = async (req, res, id) => {
    const body = preferences.get(id);
    const paymentId = `pg-${payments.size + 1}`;
    payments.set(paymentId, {
      id: paymentId,
      status: 'approved',
      external_reference: body.external_reference,
      card: { last_four_digits: '1881' },
    });
    const ts = String(Date.now());
    const requestId = `req-${paymentId}`;
    const v1 = createHmac('sha256', webhookSecret)
      .update(`id:${paymentId};request-id:${requestId};ts:${ts};`)
      .digest('hex');
    await fetch(body.notification_url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': `ts=${ts},v1=${v1}`,
        'x-request-id': requestId,
      },
      body: JSON.stringify({ type: 'payment', data: { id: paymentId } }),
    });
    res.writeHead(303, { location: body.back_urls.success });
    res.end();
  };

  const payment = (res, id) =>
    payments.has(id) ? json(res, payments.get(id)) : json(res, { message: 'not found' }, 404);

  return { ia, telegram, preference, payPage, pay, payment };
}
