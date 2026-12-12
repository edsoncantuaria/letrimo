import { getDb } from './db/client';
import { type Deps, defaultDeps } from './deps';
import type { Env } from './env';
import { publishDue } from './services/publishing';
import { collectSource, dueSources } from './services/sources';
import { getWorkspace, hasAccess } from './services/entitlement';

/** Rotina do Cron Trigger: coleta as fontes vencidas e envia os agendamentos que chegaram na hora. */
export async function runScheduled(
  env: Env,
  deps: Deps = defaultDeps,
): Promise<{ coletadas: number; enviados: number }> {
  const db = getDb(env.DB);
  let coletadas = 0;
  for (const source of await dueSources(db, deps.now())) {
    const workspace = await getWorkspace(db, source.workspaceId);
    if (!hasAccess(workspace, deps.now())) continue;
    await collectSource(db, env, deps, source);
    coletadas += 1;
  }
  const published = await publishDue(db, env, deps);
  return { coletadas, enviados: published.enviados };
}
