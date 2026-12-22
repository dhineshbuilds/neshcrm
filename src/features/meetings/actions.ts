"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
import { meetings } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

function parseDateTime(dateStr: string, timeStr: string): Date {
  const safeDate = dateStr.trim() || new Date().toISOString().slice(0, 10);
  const safeTime = timeStr.trim() || "10:00";
  const parsed = new Date(`${safeDate}T${safeTime}:00`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function parseTarget(raw: string): {
  entityType: "b2b" | "b2c" | null;
  entityId: number | null;
} {
  const [kind, idStr] = raw.split(":");
  const id = Number(idStr);
  if ((kind === "b2b" || kind === "b2c") && Number.isInteger(id) && id > 0) {
    return { entityType: kind, entityId: id };
  }
  return { entityType: null, entityId: null };
}

export async function createMeeting(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const title = String(formData.get("title") || "").trim();
  const type = String(formData.get("type") || "online_meeting").trim();
  const dateStr = String(formData.get("date") || "");
  const timeStr = String(formData.get("time") || "10:00");
  const locationOrLink =
    String(formData.get("locationOrLink") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const status = String(formData.get("status") || "upcoming").trim();
  const notes = String(formData.get("notes") || "").trim() || null;
  const { entityType, entityId } = parseTarget(
    String(formData.get("target") || "")
  );

  if (!workspaceId || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database.insert(meetings).values({
    userId,
    workspaceId,
    title,
    type: type === "onsite_meeting" ? "onsite_meeting" : "online_meeting",
    scheduledAt: parseDateTime(dateStr, timeStr),
    locationOrLink,
    entityType,
    entityId,
    contactName,
    status,
    notes,
  });

  revalidatePath(`/w/${workspaceId}/meetings`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function updateMeeting(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const title = String(formData.get("title") || "").trim();
  const type = String(formData.get("type") || "online_meeting").trim();
  const dateStr = String(formData.get("date") || "");
  const timeStr = String(formData.get("time") || "10:00");
  const locationOrLink =
    String(formData.get("locationOrLink") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const status = String(formData.get("status") || "upcoming").trim();
  const notes = String(formData.get("notes") || "").trim() || null;
  const { entityType, entityId } = parseTarget(
    String(formData.get("target") || "")
  );

  if (!workspaceId || !id || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(meetings)
    .set({
      title,
      type: type === "onsite_meeting" ? "onsite_meeting" : "online_meeting",
      scheduledAt: parseDateTime(dateStr, timeStr),
      locationOrLink,
      entityType,
      entityId,
      contactName,
      status,
      notes,
      updatedAt: new Date(),
    })
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/meetings`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function updateMeetingStatus(
  workspaceId: number,
  id: number,
  status: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(meetings)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/meetings`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function deleteMeeting(workspaceId: number, id: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .delete(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/meetings`);
  revalidatePath(`/w/${workspaceId}`);
}
