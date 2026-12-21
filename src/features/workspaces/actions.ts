"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auth, requireUserId } from "@/lib/auth";
import {
  ADMIN_ROLES,
  OWNER_ROLES,
  requireWorkspaceRole,
} from "@/lib/workspace-access";
import { INVITABLE_ROLES } from "@/config/constants";
import { users, workspaceMembers, workspaces } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "workspace";
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ── Workspace Lifecycle ────────────────────────────────────────────────────────

export async function createWorkspace(formData: FormData) {
  const session = await auth();
  const userId = session?.user?.id;
  const userEmail = session?.user?.email?.toLowerCase();
  if (!userId || !userEmail) {
    throw new Error("Unauthorized");
  }

  const database = getDatabase();
  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  const uniqueSlug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;

  const [created] = await database
    .insert(workspaces)
    .values({
      userId,
      name,
      slug: uniqueSlug,
    })
    .returning({ id: workspaces.id });

  if (created?.id) {
    await database.insert(workspaceMembers).values({
      workspaceId: created.id,
      userId,
      email: userEmail,
      role: "owner",
      status: "active",
      invitedBy: userId,
    });

    revalidatePath("/");
    redirect(`/w/${created.id}`);
  }
}

export async function renameWorkspace(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !name) return;

  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  await database
    .update(workspaces)
    .set({ name, updatedAt: new Date() })
    .where(eq(workspaces.id, workspaceId));

  revalidatePath("/");
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath(`/w/${workspaceId}/settings`);
}

export async function deleteWorkspace(workspaceId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  if (!workspaceId) return;
  await requireWorkspaceRole(userId, workspaceId, OWNER_ROLES);

  await database.delete(workspaces).where(eq(workspaces.id, workspaceId));

  revalidatePath("/");
  redirect("/");
}

// ── Team Members & Roles ───────────────────────────────────────────────────────

export async function inviteMember(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const roleRaw = String(formData.get("role") || "viewer").trim();

  if (!workspaceId || !isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (
    !INVITABLE_ROLES.includes(roleRaw as (typeof INVITABLE_ROLES)[number])
  ) {
    return { ok: false, error: "Invalid role selected." };
  }

  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  const existing = await database
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.email, email)
      )
    )
    .limit(1);

  if (existing[0]) {
    return { ok: false, error: "This email is already in the organization." };
  }

  // If the user has already signed in before, activate immediately
  const matchingUsers = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const matchedUserId = matchingUsers[0]?.id ?? null;

  await database.insert(workspaceMembers).values({
    workspaceId,
    userId: matchedUserId,
    email,
    role: roleRaw,
    status: matchedUserId ? "active" : "pending",
    invitedBy: userId,
  });

  revalidatePath(`/w/${workspaceId}/settings`);
  revalidatePath("/");
  return { ok: true };
}

export async function updateMemberRole(
  workspaceId: number,
  memberId: number,
  nextRole: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  if (
    !INVITABLE_ROLES.includes(nextRole as (typeof INVITABLE_ROLES)[number])
  ) {
    throw new Error("Invalid role");
  }

  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  const target = await database
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    )
    .limit(1);

  if (!target[0] || target[0].role === "owner") {
    throw new Error("Cannot change the owner's role directly");
  }

  await database
    .update(workspaceMembers)
    .set({ role: nextRole })
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    );

  revalidatePath(`/w/${workspaceId}/settings`);
  revalidatePath("/");
}

export async function removeMember(workspaceId: number, memberId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  const target = await database
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    )
    .limit(1);

  if (!target[0] || target[0].role === "owner") {
    throw new Error("Cannot remove the organization owner");
  }

  await database
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    );

  revalidatePath(`/w/${workspaceId}/settings`);
  revalidatePath("/");
}

export async function leaveWorkspace(workspaceId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  const role = await requireWorkspaceRole(userId, workspaceId, [
    "admin",
    "editor",
    "viewer",
  ]);
  if (!role) return;

  await database
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId)
      )
    );

  revalidatePath("/");
  redirect("/");
}

export async function transferOwnership(
  workspaceId: number,
  targetMemberId: number
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, OWNER_ROLES);

  const targetRows = await database
    .select({
      id: workspaceMembers.id,
      userId: workspaceMembers.userId,
      status: workspaceMembers.status,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.id, targetMemberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    )
    .limit(1);

  const target = targetRows[0];
  if (!target || !target.userId || target.status !== "active") {
    throw new Error(
      "Ownership can only be transferred to an active member."
    );
  }
  if (target.userId === userId) {
    throw new Error("You are already the owner.");
  }

  // Promote new owner, demote current owner to admin, update workspaces.user_id
  await database
    .update(workspaceMembers)
    .set({ role: "owner" })
    .where(
      and(
        eq(workspaceMembers.id, targetMemberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    );

  await database
    .update(workspaceMembers)
    .set({ role: "admin" })
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId)
      )
    );

  await database
    .update(workspaces)
    .set({ userId: target.userId, updatedAt: new Date() })
    .where(eq(workspaces.id, workspaceId));

  revalidatePath(`/w/${workspaceId}/settings`);
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath("/");
}
