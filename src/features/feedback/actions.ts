"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
import { feedbackItems } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

export async function createFeedback(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const title = String(formData.get("title") || "").trim();
  if (!workspaceId || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database.insert(feedbackItems).values({
    userId,
    workspaceId,
    title,
    category: String(formData.get("category") || "Bug").trim(),
    source: String(formData.get("source") || "B2C").trim(),
    reportedBy: String(formData.get("reportedBy") || "").trim() || null,
    priority: String(formData.get("priority") || "Medium").trim(),
    status: String(formData.get("status") || "Open").trim(),
    description: String(formData.get("description") || "").trim(),
  });

  revalidatePath(`/w/${workspaceId}/feedback`);
}

export async function updateFeedback(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const title = String(formData.get("title") || "").trim();
  if (!workspaceId || !id || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(feedbackItems)
    .set({
      title,
      category: String(formData.get("category") || "Bug").trim(),
      source: String(formData.get("source") || "B2C").trim(),
      reportedBy: String(formData.get("reportedBy") || "").trim() || null,
      priority: String(formData.get("priority") || "Medium").trim(),
      status: String(formData.get("status") || "Open").trim(),
      description: String(formData.get("description") || "").trim(),
      updatedAt: new Date(),
    })
    .where(
      and(eq(feedbackItems.id, id), eq(feedbackItems.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/feedback`);
}

export async function updateFeedbackStatus(
  workspaceId: number,
  id: number,
  status: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(feedbackItems)
    .set({ status, updatedAt: new Date() })
    .where(
      and(eq(feedbackItems.id, id), eq(feedbackItems.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/feedback`);
}

export async function updateFeedbackPriority(
  workspaceId: number,
  id: number,
  priority: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(feedbackItems)
    .set({ priority, updatedAt: new Date() })
    .where(
      and(eq(feedbackItems.id, id), eq(feedbackItems.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/feedback`);
}

export async function deleteFeedback(workspaceId: number, id: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .delete(feedbackItems)
    .where(
      and(eq(feedbackItems.id, id), eq(feedbackItems.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/feedback`);
}
