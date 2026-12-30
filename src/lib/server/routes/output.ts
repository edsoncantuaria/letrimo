import { Hono } from 'hono';
import {
  channelInput,
  channelPrefsInput,
  exportQuery,
  scheduleInput,
} from '../../shared/validators';
import { getDb } from '../db/client';
import type { AppBindings } from '../env';
import { readBody } from '../http/body';
import { localeOf } from '../http/locale';
import { fail, failFrom } from '../http/respond';
import {
  connectChannel,
  getChannel,
  testChannel,
  toChannelDto,
  updatePrefs,
} from '../services/channel';
import { selectItems, toCsv, toMarkdown } from '../services/export';
import {
  cancelSchedule,
  listOutput,
  removeFromQueue,
  schedule,
  sendNow,
} from '../services/publishing';

export const outputRoutes = new Hono<AppBindings>();

outputRoutes.get('/saida', async (c) => {
  const db = getDb(c.env.DB);
  const { workspaceId } = c.var.user;
  const channel = await getChannel(db, workspaceId);
  return c.json({
    ...(await listOutput(db, workspaceId)),
    canal: channel ? toChannelDto(channel) : null,
    telegramConfigurado: Boolean(c.env.TELEGRAM_BOT_TOKEN),
  });
});

outputRoutes.post('/saida/:id/enviar', async (c) => {
  try {
    const result = await sendNow(
      getDb(c.env.DB),
      c.env,
      c.var.deps,
      c.var.user.workspaceId,
      c.req.param('id'),
    );
    return typeof result === 'string' ? fail(c, result) : c.json(result);
  } catch (error) {
    return failFrom(c, error);
  }
});

outputRoutes.post('/saida/:id/agendar', async (c) => {
  const body = await readBody(c, scheduleInput);
  if ('response' in body) return body.response;
  const result = await schedule(
    getDb(c.env.DB),
    c.var.user.workspaceId,
    c.req.param('id'),
    body.data.quando,
    c.var.deps.now(),
  );
  return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
});

outputRoutes.post('/saida/:id/cancelar-agendamento', async (c) => {
  const result = await cancelSchedule(getDb(c.env.DB), c.var.user.workspaceId, c.req.param('id'));
  return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
});

outputRoutes.delete('/saida/:id', async (c) => {
  const result = await removeFromQueue(
    getDb(c.env.DB),
    c.var.user.workspaceId,
    c.req.param('id'),
    c.var.deps.now(),
  );
  return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
});

outputRoutes.put('/canal', async (c) => {
  const body = await readBody(c, channelInput);
  if ('response' in body) return body.response;
  try {
    const result = await connectChannel(
      getDb(c.env.DB),
      c.env,
      c.var.deps,
      c.var.user.workspaceId,
      body.data.canal,
    );
    return typeof result === 'string' ? fail(c, result) : c.json(toChannelDto(result));
  } catch (error) {
    return failFrom(c, error);
  }
});

outputRoutes.post('/canal/testar', async (c) => {
  try {
    await testChannel(getDb(c.env.DB), c.env, c.var.deps, c.var.user.workspaceId);
    return c.json({ ok: true });
  } catch (error) {
    return failFrom(c, error);
  }
});

outputRoutes.patch('/canal/preferencias', async (c) => {
  const body = await readBody(c, channelPrefsInput);
  if ('response' in body) return body.response;
  const row = await updatePrefs(getDb(c.env.DB), c.var.user.workspaceId, body.data);
  return row ? c.json(toChannelDto(row)) : fail(c, 'sem_canal');
});

outputRoutes.get('/exportar', async (c) => {
  const query = exportQuery.safeParse(c.req.query());
  if (!query.success) return fail(c, 'dados_invalidos');
  const { formato, escopo, aba, item } = query.data;
  const output = await listOutput(getDb(c.env.DB), c.var.user.workspaceId);
  const items = selectItems(output, escopo, aba ?? 'fila', item);
  const csv = formato === 'csv';
  const locale = localeOf(c);
  return new Response(csv ? toCsv(items, locale) : toMarkdown(items, locale), {
    headers: {
      'content-type': csv ? 'text/csv; charset=utf-8' : 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="roteiros-letrimo.${csv ? 'csv' : 'md'}"`,
      'cache-control': 'no-store',
    },
  });
});
