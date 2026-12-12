import { Hono } from 'hono';
import { hashtagsInput, sentencesInput } from '../../shared/validators';
import { getDb } from '../db/client';
import type { AppBindings } from '../env';
import { readBody } from '../http/body';
import { fail, failFrom } from '../http/respond';
import {
  advance,
  discard,
  editHashtags,
  editSentences,
  generate,
} from '../services/script-actions';
import { getStory, listStories } from '../services/stories';

export const storyRoutes = new Hono<AppBindings>();

storyRoutes.get('/noticias', async (c) =>
  c.json({ itens: await listStories(getDb(c.env.DB), c.var.user.workspaceId) }),
);

storyRoutes.get('/noticias/:id', async (c) => {
  const story = await getStory(getDb(c.env.DB), c.var.user.workspaceId, c.req.param('id'));
  return story ? c.json(story) : fail(c, 'nao_encontrada');
});

storyRoutes.post('/noticias/:id/roteiro', async (c) => {
  const db = getDb(c.env.DB);
  const { workspaceId } = c.var.user;
  try {
    const result = await generate(db, c.env, c.var.deps, workspaceId, c.req.param('id'));
    if (typeof result === 'string') return fail(c, result);
    return c.json(await getStory(db, workspaceId, c.req.param('id')), 201);
  } catch (error) {
    return failFrom(c, error);
  }
});

storyRoutes.put('/noticias/:id/roteiro', async (c) => {
  const body = await readBody(c, sentencesInput);
  if ('response' in body) return body.response;
  const db = getDb(c.env.DB);
  const { workspaceId } = c.var.user;
  const result = await editSentences(
    db,
    workspaceId,
    c.req.param('id'),
    body.data.frases,
    c.var.deps.now(),
  );
  if (typeof result === 'string') return fail(c, result);
  return c.json({
    ...(await getStory(db, workspaceId, c.req.param('id'))),
    avisoDuracao: result.avisoDuracao,
  });
});

storyRoutes.put('/noticias/:id/hashtags', async (c) => {
  const body = await readBody(c, hashtagsInput);
  if ('response' in body) return body.response;
  const result = await editHashtags(
    getDb(c.env.DB),
    c.var.user.workspaceId,
    c.req.param('id'),
    body.data.hashtags,
    c.var.deps.now(),
  );
  return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
});

for (const [path, to] of [
  ['revisao', 'revisao'],
  ['aprovar', 'aprovado'],
] as const) {
  storyRoutes.post(`/noticias/:id/${path}`, async (c) => {
    const result = await advance(
      getDb(c.env.DB),
      c.var.user.workspaceId,
      c.req.param('id'),
      to,
      c.var.deps.now(),
    );
    return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
  });
}

storyRoutes.delete('/noticias/:id/roteiro', async (c) => {
  const result = await discard(getDb(c.env.DB), c.var.user.workspaceId, c.req.param('id'));
  return result === 'ok' ? c.json({ ok: true }) : fail(c, result);
});
