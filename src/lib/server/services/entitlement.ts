import { and, count, eq, gte } from 'drizzle-orm';
import { PLANS, TRIAL_LIMITS, planById } from '../../shared/plans';
import type { AppDb } from '../db/client';
import { scripts, sources, workspaces } from '../db/schema';

export type WorkspaceRow = typeof workspaces.$inferSelect;

export interface Limits {
  scripts: number;
  sources: number;
}

export const limitsOf = (workspace: WorkspaceRow): Limits => {
  const plan = planById(workspace.plan);
  return plan ? { scripts: plan.scripts, sources: plan.sources } : TRIAL_LIMITS;
};

export const hasAccess = (workspace: WorkspaceRow, now: number): boolean =>
  now < workspace.accessUntil;

/** Início do mês corrente em UTC (a contagem de roteiros reinicia nele). */
export const monthStart = (now: number): number => {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
};

export async function getWorkspace(db: AppDb, id: string): Promise<WorkspaceRow> {
  const row = await db.select().from(workspaces).where(eq(workspaces.id, id)).get();
  if (!row) throw new Error('Workspace inexistente.');
  return row;
}

export async function usageOf(
  db: AppDb,
  workspaceId: string,
  now: number,
): Promise<{ scripts: number; sources: number }> {
  const made = await db
    .select({ n: count() })
    .from(scripts)
    .where(and(eq(scripts.workspaceId, workspaceId), gte(scripts.createdAt, monthStart(now))))
    .get();
  const fonts = await db
    .select({ n: count() })
    .from(sources)
    .where(eq(sources.workspaceId, workspaceId))
    .get();
  return { scripts: made?.n ?? 0, sources: fonts?.n ?? 0 };
}

export const planName = (workspace: WorkspaceRow): string =>
  PLANS.find((p) => p.id === workspace.plan)?.name ?? 'Teste de 7 dias';
