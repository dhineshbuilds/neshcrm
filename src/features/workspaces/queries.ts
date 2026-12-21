import { and, asc, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2cLeads, workspaces } from "@/db/schema";
import type {
  WorkspaceItem,
  WorkspaceSummary,
} from "@/features/workspaces/types";

export async function getUserWorkspaces(
  userId: string
): Promise<WorkspaceSummary[]> {
  if (!db || !userId) return [];

  const [wsRows, b2bCounts, b2cCounts] = await Promise.all([
    db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        createdAt: workspaces.createdAt,
      })
      .from(workspaces)
      .where(eq(workspaces.userId, userId))
      .orderBy(asc(workspaces.id)),
    db
      .select({
        workspaceId: b2bLeads.workspaceId,
        total: count(),
      })
      .from(b2bLeads)
      .where(eq(b2bLeads.userId, userId))
      .groupBy(b2bLeads.workspaceId),
    db
      .select({
        workspaceId: b2cLeads.workspaceId,
        total: count(),
      })
      .from(b2cLeads)
      .where(eq(b2cLeads.userId, userId))
      .groupBy(b2cLeads.workspaceId),
  ]);

  const b2bMap = new Map(b2bCounts.map((r) => [r.workspaceId, Number(r.total)]));
  const b2cMap = new Map(b2cCounts.map((r) => [r.workspaceId, Number(r.total)]));

  return wsRows.map((w) => ({
    id: w.id,
    name: w.name,
    slug: w.slug,
    createdAt: w.createdAt.toISOString(),
    b2bCount: b2bMap.get(w.id) ?? 0,
    b2cCount: b2cMap.get(w.id) ?? 0,
  }));
}

export async function getWorkspaceById(
  userId: string,
  workspaceId: number
): Promise<WorkspaceItem | null> {
  if (!db || !userId || !Number.isInteger(workspaceId) || workspaceId <= 0) {
    return null;
  }

  const rows = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      createdAt: workspaces.createdAt,
    })
    .from(workspaces)
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
    .limit(1);

  const w = rows[0];
  if (!w) return null;

  return {
    id: w.id,
    name: w.name,
    slug: w.slug,
    createdAt: w.createdAt.toISOString(),
  };
}
