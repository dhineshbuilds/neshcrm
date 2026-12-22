"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
import { activities, b2cLeads } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

function parseOptionalDate(raw: FormDataEntryValue | null): Date | null {
  const str = String(raw ?? "").trim();
  if (!str) return null;
  const parsed = new Date(`${str}T12:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function assertContactInWorkspace(
  workspaceId: number,
  contactId: number
) {
  const database = getDatabase();
  const rows = await database
    .select({ id: b2cLeads.id })
    .from(b2cLeads)
    .where(
      and(eq(b2cLeads.id, contactId), eq(b2cLeads.workspaceId, workspaceId))
    )
    .limit(1);

  if (!rows[0]) {
    throw new Error("Contact not found");
  }
}

// ── B2C Contacts CRUD ──────────────────────────────────────────────────────────

export async function createB2CContact(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const fullName = String(formData.get("fullName") || "").trim();
  if (!workspaceId || !fullName) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database.insert(b2cLeads).values({
    userId,
    workspaceId,
    fullName,
    phone: String(formData.get("phone") || "").trim() || null,
    email: String(formData.get("email") || "").trim() || null,
    linkedinUrl: String(formData.get("linkedinUrl") || "").trim() || null,
    location: String(formData.get("location") || "").trim() || null,
    organization: String(formData.get("organization") || "").trim() || null,
    program: String(formData.get("program") || "").trim() || null,
    paymentStatus: String(formData.get("paymentStatus") || "Not Paid").trim(),
    outreachStatus: String(
      formData.get("outreachStatus") || "Not contacted"
    ).trim(),
    notes: String(formData.get("notes") || "").trim() || null,
  });

  revalidatePath(`/w/${workspaceId}/b2c`);
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath("/");
}

export async function updateB2CContact(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const fullName = String(formData.get("fullName") || "").trim();
  if (!workspaceId || !id || !fullName) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(b2cLeads)
    .set({
      fullName,
      phone: String(formData.get("phone") || "").trim() || null,
      email: String(formData.get("email") || "").trim() || null,
      linkedinUrl: String(formData.get("linkedinUrl") || "").trim() || null,
      location: String(formData.get("location") || "").trim() || null,
      organization: String(formData.get("organization") || "").trim() || null,
      program: String(formData.get("program") || "").trim() || null,
      paymentStatus: String(formData.get("paymentStatus") || "Not Paid").trim(),
      outreachStatus: String(
        formData.get("outreachStatus") || "Not contacted"
      ).trim(),
      notes: String(formData.get("notes") || "").trim() || null,
      updatedAt: new Date(),
    })
    .where(and(eq(b2cLeads.id, id), eq(b2cLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2c`);
  revalidatePath(`/w/${workspaceId}/b2c/${id}`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function updateB2CStatus(
  workspaceId: number,
  id: number,
  outreachStatus: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(b2cLeads)
    .set({ outreachStatus, updatedAt: new Date() })
    .where(and(eq(b2cLeads.id, id), eq(b2cLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2c`);
  revalidatePath(`/w/${workspaceId}/b2c/${id}`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function updateB2CPayment(
  workspaceId: number,
  id: number,
  paymentStatus: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(b2cLeads)
    .set({ paymentStatus, updatedAt: new Date() })
    .where(and(eq(b2cLeads.id, id), eq(b2cLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2c`);
  revalidatePath(`/w/${workspaceId}/b2c/${id}`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function deleteB2CContact(workspaceId: number, id: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertContactInWorkspace(workspaceId, id);

  await database
    .delete(activities)
    .where(
      and(
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityType, "b2c"),
        eq(activities.entityId, id)
      )
    );

  await database
    .delete(b2cLeads)
    .where(and(eq(b2cLeads.id, id), eq(b2cLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2c`);
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath("/");
}

// ── B2C Follow-ups / Conversations ─────────────────────────────────────────────

export async function addB2CConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const contactId = Number(formData.get("contactId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const activityDate =
    parseOptionalDate(formData.get("activityDate")) ?? new Date();

  if (!workspaceId || !contactId || !summary) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertContactInWorkspace(workspaceId, contactId);

  await database.insert(activities).values({
    userId,
    workspaceId,
    entityType: "b2c",
    entityId: contactId,
    label,
    activityDate,
    type,
    summary,
  });

  await database
    .update(b2cLeads)
    .set({ lastContactAt: new Date(), updatedAt: new Date() })
    .where(
      and(eq(b2cLeads.id, contactId), eq(b2cLeads.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/b2c/${contactId}`);
  revalidatePath(`/w/${workspaceId}/b2c`);
}

export async function updateB2CConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const activityId = Number(formData.get("activityId"));
  const contactId = Number(formData.get("contactId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const activityDate = parseOptionalDate(formData.get("activityDate"));

  if (!workspaceId || !activityId || !contactId || !summary) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(activities)
    .set({ label, activityDate, type, summary })
    .where(
      and(
        eq(activities.id, activityId),
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityType, "b2c"),
        eq(activities.entityId, contactId)
      )
    );

  revalidatePath(`/w/${workspaceId}/b2c/${contactId}`);
}

export async function deleteB2CConversation(
  workspaceId: number,
  activityId: number,
  contactId: number
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .delete(activities)
    .where(
      and(
        eq(activities.id, activityId),
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityType, "b2c"),
        eq(activities.entityId, contactId)
      )
    );

  revalidatePath(`/w/${workspaceId}/b2c/${contactId}`);
}
