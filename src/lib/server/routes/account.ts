import { Hono } from 'hono';
import { planById } from '../../shared/plans';
import { settingsInput } from '../../shared/validators';
import { getDb } from '../db/client';
import { workspaces } from '../db/schema';
import { eq } from 'drizzle-orm';
import type { AppBindings } from '../env';
import { readBody } from '../http/body';
import { getWorkspace, hasAccess, limitsOf, planName, usageOf } from '../services/entitlement';

export const accountRoutes = new Hono<AppBindings>();

accountRoutes.get('/me', async (c) => {
  const user = c.var.user;
  const db = getDb(c.env.DB);
  const now = c.var.deps.now();
  const workspace = await getWorkspace(db, user.workspaceId);
  const limits = limitsOf(workspace);
  const usage = await usageOf(db, user.workspaceId, now);
  return c.json({
    usuario: { nome: user.name, email: user.email },
    tom: workspace.tone,
    plano: {
      id: planById(workspace.plan)?.id ?? 'teste',
      nome: planName(workspace),
      ativoAte: workspace.accessUntil,
      emTeste: workspace.plan === 'teste',
      expirado: !hasAccess(workspace, now),
    },
    uso: { roteiros: usage.scripts, fontes: usage.sources },
    limites: { roteiros: limits.scripts, fontes: limits.sources },
    ia: Boolean(c.env.OPENROUTER_API_KEY && c.env.OPENROUTER_MODEL),
  });
});

accountRoutes.put('/config', async (c) => {
  const body = await readBody(c, settingsInput);
  if ('response' in body) return body.response;
  await getDb(c.env.DB)
    .update(workspaces)
    .set({ tone: body.data.tom })
    .where(eq(workspaces.id, c.var.user.workspaceId));
  return c.json({ ok: true });
});
