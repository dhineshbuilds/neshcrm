"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getSession, requireUserId } from "@/lib/auth";
import {
  ADMIN_ROLES,
  OWNER_ROLES,
  requireWorkspaceRole,
} from "@/lib/workspace-access";
import { INVITABLE_ROLES, type WorkspaceRole } from "@/config/constants";
import {
  generateInviteToken,
  getAppBaseUrl,
  getInviteExpiry,
  hashInviteToken,
} from "@/lib/invite-token";
import { sendEmail } from "@/lib/email";
import { buildWorkspaceInviteEmail } from "@/lib/email/templates/workspace-invite";
import { workspaceMembers, workspaces } from "@/db/schema";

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

export interface InviteActionResult {
  ok: boolean;
  inviteUrl?: string;
  emailSent?: boolean;
  error?: string;
  warning?: string;
}

// ── Workspace Lifecycle ────────────────────────────────────────────────────────

export async function createWorkspace(formData: FormData) {
  const session = await getSession();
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
      acceptedAt: new Date(),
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

// ── Team Members & Email Invitations ───────────────────────────────────────────

export async function inviteMember(
  formData: FormData
): Promise<InviteActionResult> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, error: "Unauthorized. Please sign in again." };
  }

  const database = getDatabase();
  const workspaceId = Number(formData.get("workspaceId"));
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const roleRaw = String(formData.get("role") || "editor").trim();

  if (!workspaceId || !isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (!INVITABLE_ROLES.includes(roleRaw as (typeof INVITABLE_ROLES)[number])) {
    return { ok: false, error: "Invalid role selected." };
  }

  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  const [existing, wsRows] = await Promise.all([
    database
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.email, email)
        )
      )
      .limit(1),
    database
      .select({ name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1),
  ]);

  if (existing[0]) {
    return { ok: false, error: "This email is already in the organization." };
  }

  const workspaceName = wsRows[0]?.name ?? "Organization";
  const inviterName = session.user?.name || session.user?.email || "A teammate";

  // Always create a pending invite with a SHA-256 hashed 7-day token
  const rawToken = generateInviteToken();
  const inviteTokenHash = hashInviteToken(rawToken);
  const inviteExpiresAt = getInviteExpiry();
  const inviteUrl = `${getAppBaseUrl()}/invite/${rawToken}`;

  await database.insert(workspaceMembers).values({
    workspaceId,
    userId: null,
    email,
    role: roleRaw,
    status: "pending",
    inviteTokenHash,
    inviteExpiresAt,
    invitedBy: userId,
  });

  const emailContent = buildWorkspaceInviteEmail({
    inviterName,
    workspaceName,
    role: roleRaw as WorkspaceRole,
    inviteUrl,
  });

  const sendResult = await sendEmail({
    to: email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
  });

  revalidatePath(`/w/${workspaceId}/settings`);

  if (!sendResult.sent) {
    return {
      ok: true,
      inviteUrl,
      emailSent: false,
      warning:
        sendResult.error ??
        "Invite created, but email could not be sent. Copy the link below to share manually.",
    };
  }

  return { ok: true, inviteUrl, emailSent: true };
}

export async function resendInvite(
  workspaceId: number,
  memberId: number
): Promise<InviteActionResult> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, error: "Unauthorized." };
  }

  const database = getDatabase();
  await requireWorkspaceRole(userId, workspaceId, ADMIN_ROLES);

  const [memberRows, wsRows] = await Promise.all([
    database
      .select({
        id: workspaceMembers.id,
        email: workspaceMembers.email,
        role: workspaceMembers.role,
        status: workspaceMembers.status,
      })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.id, memberId),
          eq(workspaceMembers.workspaceId, workspaceId)
        )
      )
      .limit(1),
    database
      .select({ name: workspaces.name })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1),
  ]);

  const member = memberRows[0];
  if (!member || member.status !== "pending") {
    return { ok: false, error: "Pending invitation not found." };
  }

  const rawToken = generateInviteToken();
  const inviteTokenHash = hashInviteToken(rawToken);
  const inviteExpiresAt = getInviteExpiry();
  const inviteUrl = `${getAppBaseUrl()}/invite/${rawToken}`;

  await database
    .update(workspaceMembers)
    .set({
      inviteTokenHash,
      inviteExpiresAt,
      invitedBy: userId,
    })
    .where(
      and(
        eq(workspaceMembers.id, memberId),
        eq(workspaceMembers.workspaceId, workspaceId)
      )
    );

  const emailContent = buildWorkspaceInviteEmail({
    inviterName: session.user?.name || session.user?.email || "A teammate",
    workspaceName: wsRows[0]?.name ?? "Organization",
    role: member.role as WorkspaceRole,
    inviteUrl,
  });

  const sendResult = await sendEmail({
    to: member.email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
  });

  revalidatePath(`/w/${workspaceId}/settings`);

  if (!sendResult.sent) {
    return {
      ok: true,
      inviteUrl,
      emailSent: false,
      warning:
        sendResult.error ??
        "Invite link rotated, but email could not be sent. Copy the link below.",
    };
  }

  return { ok: true, inviteUrl, emailSent: true };
}

export async function acceptInviteByToken(formData: FormData) {
  const session = await getSession();
  const userId = session?.user?.id;
  const userEmail = session?.user?.email?.trim().toLowerCase();
  const rawToken = String(formData.get("token") || "").trim();

  if (!rawToken) {
    redirect("/");
  }

  if (!userId || !userEmail) {
    redirect(`/login`);
  }

  const database = getDatabase();
  const tokenHash = hashInviteToken(rawToken);

  const rows = await database
    .select({
      id: workspaceMembers.id,
      workspaceId: workspaceMembers.workspaceId,
      email: workspaceMembers.email,
      status: workspaceMembers.status,
      inviteExpiresAt: workspaceMembers.inviteExpiresAt,
    })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.inviteTokenHash, tokenHash))
    .limit(1);

  const invite = rows[0];
  if (!invite) {
    redirect(`/invite/${rawToken}`);
  }

  if (invite.status === "active") {
    redirect(`/w/${invite.workspaceId}`);
  }

  if (
    invite.inviteExpiresAt &&
    invite.inviteExpiresAt.getTime() < Date.now()
  ) {
    redirect(`/invite/${rawToken}`);
  }

  if (invite.email.toLowerCase() !== userEmail) {
    redirect(`/invite/${rawToken}`);
  }

  await database
    .update(workspaceMembers)
    .set({
      userId,
      status: "active",
      inviteTokenHash: null,
      inviteExpiresAt: null,
      acceptedAt: new Date(),
    })
    .where(eq(workspaceMembers.id, invite.id));

  revalidatePath("/");
  revalidatePath(`/w/${invite.workspaceId}/settings`);
  redirect(`/w/${invite.workspaceId}`);
}

export async function updateMemberRole(
  workspaceId: number,
  memberId: number,
  nextRole: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  if (!INVITABLE_ROLES.includes(nextRole as (typeof INVITABLE_ROLES)[number])) {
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
    throw new Error("Ownership can only be transferred to an active member.");
  }
  if (target.userId === userId) {
    throw new Error("You are already the owner.");
  }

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
