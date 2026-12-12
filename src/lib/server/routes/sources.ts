import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { sourceInput, sourcePatch } from '../../shared/validators';
import { getDb } from '../db/client';
import { sources } from '../db/schema';
import type { AppBindings } from '../env';
import { readBody } from '../http/body';
import { fail } from '../http/respond';
import { getWorkspace, hasAccess, limitsOf } from '../services/entitlement';
import {
  collectSource,
  countSources,
  createSource,
  findSource,
  listSources,
  toDto,
} from '../services/sources';

export const sourceRoutes = new Hono<AppBindings>();

sourceRoutes.get('/fontes', async (c) =>
  c.json({ itens: await listSources(getDb(c.env.DB), c.var.user.workspaceId) }),
);

sourceRoutes.post('/fontes', async (c) => {
  const body = await readBody(c, sourceInput);
  if ('response' in body) return body.response;
  const db = getDb(c.env.DB);
  const { workspaceId } = c.var.user;
  const workspace = await getWorkspace(db, workspaceId);
  if (!hasAccess(workspace, c.var.deps.now())) return fail(c, 'plano_expirado');
  if ((await countSources(db, workspaceId)) >= limitsOf(workspace).sources)
    return fail(c, 'limite_do_plano');
  const created = await createSource(db, workspaceId, body.data, c.var.deps.now());
  if (created === 'duplicada') return fail(c, 'fonte_duplicada');
  const result = await collectSource(db, c.env, c.var.deps, created);
  const fresh = await findSource(db, workspaceId, created.id);
  return c.json(
    {
      fonte: fresh ? toDto(fresh, result.novas) : null,
      novas: result.novas,
      erro: result.erro ?? null,
    },
    201,
  );
});

sourceRoutes.patch('/fontes/:id', async (c) => {
  const body = await readBody(c, sourcePatch);
  if ('response' in body) return body.response;
  const db = getDb(c.env.DB);
  const changed = await db
    .update(sources)
    .set({ active: body.data.ativa })
    .where(and(eq(sources.id, c.req.param('id')), eq(sources.workspaceId, c.var.user.workspaceId)))
    .returning({ id: sources.id });
  return changed.length ? c.json({ ok: true }) : fail(c, 'nao_encontrada');
});

sourceRoutes.delete('/fontes/:id', async (c) => {
  const removed = await getDb(c.env.DB)
    .delete(sources)
    .where(and(eq(sources.id, c.req.param('id')), eq(sources.workspaceId, c.var.user.workspaceId)))
    .returning({ id: sources.id });
  return removed.length ? c.json({ ok: true }) : fail(c, 'nao_encontrada');
});

sourceRoutes.post('/fontes/:id/coletar', async (c) => {
  const db = getDb(c.env.DB);
  const source = await findSource(db, c.var.user.workspaceId, c.req.param('id'));
  if (!source) return fail(c, 'nao_encontrada');
  const result = await collectSource(db, c.env, c.var.deps, source);
  return c.json({ novas: result.novas, erro: result.erro ?? null });
});
