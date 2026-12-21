import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workspaceMembers, workspaces } from "@/db/schema";
import type { WorkspaceRole } from "@/config/constants";

export const ALL_ROLES: WorkspaceRole[] = [
  "owner",
  "admin",
  "editor",
  "viewer",
];
export const EDIT_ROLES: WorkspaceRole[] = ["owner", "admin", "editor"];
export const ADMIN_ROLES: WorkspaceRole[] = ["owner", "admin"];
export const OWNER_ROLES: WorkspaceRole[] = ["owner"];

export function canEditData(role: WorkspaceRole): boolean {
  return EDIT_ROLES.includes(role);
}

export function canManageMembers(role: WorkspaceRole): boolean {
  return ADMIN_ROLES.includes(role);
}

export function isOwner(role: WorkspaceRole): boolean {
  return role === "owner";
}

export const getWorkspaceRole = cache(
  async (
    userId: string,
    workspaceId: number
  ): Promise<WorkspaceRole | null> => {
    if (!db || !userId || !Number.isInteger(workspaceId) || workspaceId <= 0) {
      return null;
    }

    const membership = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId),
          eq(workspaceMembers.status, "active")
        )
      )
      .limit(1);

    if (membership[0]?.role) {
      return membership[0].role as WorkspaceRole;
    }

    // Defensive fallback for workspace creator
    const owned = await db
      .select({ id: workspaces.id })
      .from(workspaces)
      .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
      .limit(1);

    return owned[0] ? "owner" : null;
  }
);

export async function requireWorkspaceRole(
  userId: string,
  workspaceId: number,
  allowedRoles: WorkspaceRole[]
): Promise<WorkspaceRole> {
  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role || !allowedRoles.includes(role)) {
    throw new Error("Forbidden: insufficient workspace permissions");
  }
  return role;
}
