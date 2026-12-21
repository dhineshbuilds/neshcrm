import { cache } from "react";
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  b2bLeads,
  b2cLeads,
  users,
  workspaceMembers,
  workspaces,
} from "@/db/schema";
import type { WorkspaceRole } from "@/config/constants";
import type {
  WorkspaceItem,
  WorkspaceMemberItem,
  WorkspaceSummary,
} from "@/features/workspaces/types";

export const getUserWorkspaces = cache(
  async (userId: string): Promise<WorkspaceSummary[]> => {
  if (!db || !userId) return [];

  const memberships = await db
    .select({
      workspaceId: workspaceMembers.workspaceId,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.status, "active")
      )
    );

  const roleMap = new Map<number, WorkspaceRole>(
    memberships.map((m) => [m.workspaceId, m.role as WorkspaceRole])
  );
  const wsIds = Array.from(roleMap.keys());

  if (wsIds.length === 0) return [];

  const [wsRows, b2bCounts, b2cCounts] = await Promise.all([
    db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        createdAt: workspaces.createdAt,
      })
      .from(workspaces)
      .where(inArray(workspaces.id, wsIds))
      .orderBy(asc(workspaces.id)),
    db
      .select({
        workspaceId: b2bLeads.workspaceId,
        total: count(),
      })
      .from(b2bLeads)
      .where(inArray(b2bLeads.workspaceId, wsIds))
      .groupBy(b2bLeads.workspaceId),
    db
      .select({
        workspaceId: b2cLeads.workspaceId,
        total: count(),
      })
      .from(b2cLeads)
      .where(inArray(b2cLeads.workspaceId, wsIds))
      .groupBy(b2cLeads.workspaceId),
  ]);

  const b2bMap = new Map(b2bCounts.map((r) => [r.workspaceId, Number(r.total)]));
  const b2cMap = new Map(b2cCounts.map((r) => [r.workspaceId, Number(r.total)]));

  return wsRows.map((w) => ({
    id: w.id,
    name: w.name,
    slug: w.slug,
    role: roleMap.get(w.id) ?? "viewer",
    createdAt: w.createdAt.toISOString(),
    b2bCount: b2bMap.get(w.id) ?? 0,
    b2cCount: b2cMap.get(w.id) ?? 0,
  }));
});

export const getWorkspaceById = cache(
  async (
    userId: string,
    workspaceId: number
  ): Promise<WorkspaceItem | null> => {
  if (!db || !userId || !Number.isInteger(workspaceId) || workspaceId <= 0) {
    return null;
  }

  const rows = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      createdAt: workspaces.createdAt,
      role: workspaceMembers.role,
    })
    .from(workspaces)
    .innerJoin(
      workspaceMembers,
      and(
        eq(workspaceMembers.workspaceId, workspaces.id),
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.status, "active")
      )
    )
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  const w = rows[0];
  if (!w) return null;

  return {
    id: w.id,
    name: w.name,
    slug: w.slug,
    role: w.role as WorkspaceRole,
    createdAt: w.createdAt.toISOString(),
  };
});

export async function getWorkspaceMembers(
  workspaceId: number
): Promise<WorkspaceMemberItem[]> {
  if (!db || !Number.isInteger(workspaceId) || workspaceId <= 0) return [];

  const rows = await db
    .select({
      id: workspaceMembers.id,
      userId: workspaceMembers.userId,
      name: users.name,
      email: workspaceMembers.email,
      image: users.image,
      role: workspaceMembers.role,
      status: workspaceMembers.status,
      createdAt: workspaceMembers.createdAt,
    })
    .from(workspaceMembers)
    .leftJoin(users, eq(workspaceMembers.userId, users.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .orderBy(asc(workspaceMembers.id));

  return rows.map((r) => ({
    ...r,
    role: r.role as WorkspaceRole,
    status: r.status === "active" ? "active" : "pending",
    createdAt: r.createdAt.toISOString(),
  }));
}
