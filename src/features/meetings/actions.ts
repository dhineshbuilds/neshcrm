"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
import { meetings } from "@/db/schema";
import {
  createGoogleCalendarEvent,
  updateGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
} from "@/lib/google-calendar";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

function parseDateTime(dateStr: string, timeStr: string): Date {
  const safeDate = dateStr.trim() || new Date().toISOString().slice(0, 10);
  const safeTime = timeStr.trim() || "10:00";
  // Treat user-entered date/time as IST (+05:30) so server UTC never shifts it
  const parsed = new Date(`${safeDate}T${safeTime}:00+05:30`);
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
  const typeRaw = String(formData.get("type") || "online_meeting").trim();
  const type = typeRaw === "onsite_meeting" ? "onsite_meeting" : "online_meeting";
  const dateStr = String(formData.get("date") || "");
  const timeStr = String(formData.get("time") || "10:00");
  const durationMinutes = Number(formData.get("durationMinutes")) || 30;
  const scheduledAt = parseDateTime(dateStr, timeStr);
  let locationOrLink =
    String(formData.get("locationOrLink") || "").trim() || null;
  const attendeeEmail =
    String(formData.get("attendeeEmail") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const status = String(formData.get("status") || "upcoming").trim();
  const notes = String(formData.get("notes") || "").trim() || null;
  const syncCalendar = formData.get("syncCalendar") === "on";
  const { entityType, entityId } = parseTarget(
    String(formData.get("target") || "")
  );

  if (!workspaceId || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  let googleEventId: string | null = null;
  if (syncCalendar) {
    const calResult = await createGoogleCalendarEvent(userId, {
      title,
      description: notes,
      scheduledAt,
      durationMinutes,
      isOnline: type === "online_meeting",
      location: locationOrLink,
      attendeeEmail,
    });
    if (calResult) {
      googleEventId = calResult.eventId;
      if (type === "online_meeting" && !locationOrLink && calResult.meetLink) {
        locationOrLink = calResult.meetLink;
      }
    }
  }

  await database.insert(meetings).values({
    userId,
    workspaceId,
    title,
    type,
    scheduledAt,
    locationOrLink,
    attendeeEmail,
    googleEventId,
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
  const typeRaw = String(formData.get("type") || "online_meeting").trim();
  const type = typeRaw === "onsite_meeting" ? "onsite_meeting" : "online_meeting";
  const dateStr = String(formData.get("date") || "");
  const timeStr = String(formData.get("time") || "10:00");
  const durationMinutes = Number(formData.get("durationMinutes")) || 30;
  const scheduledAt = parseDateTime(dateStr, timeStr);
  let locationOrLink =
    String(formData.get("locationOrLink") || "").trim() || null;
  const attendeeEmail =
    String(formData.get("attendeeEmail") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const status = String(formData.get("status") || "upcoming").trim();
  const notes = String(formData.get("notes") || "").trim() || null;
  const { entityType, entityId } = parseTarget(
    String(formData.get("target") || "")
  );

  if (!workspaceId || !id || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  const [existing] = await database
    .select({ googleEventId: meetings.googleEventId })
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)))
    .limit(1);

  let googleEventId = existing?.googleEventId ?? null;
  if (googleEventId) {
    await updateGoogleCalendarEvent(userId, googleEventId, {
      title,
      description: notes,
      scheduledAt,
      durationMinutes,
      isOnline: type === "online_meeting",
      location: locationOrLink,
      attendeeEmail,
    });
  } else if (formData.get("syncCalendar") === "on") {
    const calResult = await createGoogleCalendarEvent(userId, {
      title,
      description: notes,
      scheduledAt,
      durationMinutes,
      isOnline: type === "online_meeting",
      location: locationOrLink,
      attendeeEmail,
    });
    if (calResult) {
      googleEventId = calResult.eventId;
      if (type === "online_meeting" && !locationOrLink && calResult.meetLink) {
        locationOrLink = calResult.meetLink;
      }
    }
  }

  await database
    .update(meetings)
    .set({
      title,
      type,
      scheduledAt,
      locationOrLink,
      attendeeEmail,
      googleEventId,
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

  const [existing] = await database
    .select({ googleEventId: meetings.googleEventId })
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)))
    .limit(1);

  if (existing?.googleEventId) {
    await deleteGoogleCalendarEvent(userId, existing.googleEventId);
  }

  await database
    .delete(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/meetings`);
  revalidatePath(`/w/${workspaceId}`);
}
