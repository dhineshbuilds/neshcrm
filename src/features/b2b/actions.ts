"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { b2bLeads, b2bContacts, activities } from "@/db/schema";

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

async function assertLeadOwnership(userId: string, leadId: number) {
  const database = getDatabase();
  const rows = await database
    .select({ id: b2bLeads.id })
    .from(b2bLeads)
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.userId, userId)))
    .limit(1);

  if (!rows[0]) {
    throw new Error("Organization not found");
  }
}

// ── Organizations ──────────────────────────────────────────────────────────────

export async function createOrganization(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!organization) return;

  await database.insert(b2bLeads).values({
    userId,
    organization,
    segment,
    location,
    status,
  });

  revalidatePath("/b2b");
  revalidatePath("/");
}

export async function updateOrganization(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const id = Number(formData.get("id"));
  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!id || !organization) return;

  await database
    .update(b2bLeads)
    .set({ organization, segment, location, status, updatedAt: new Date() })
    .where(and(eq(b2bLeads.id, id), eq(b2bLeads.userId, userId)));

  revalidatePath("/b2b");
  revalidatePath(`/b2b/${id}`);
  revalidatePath("/");
}

export async function updateOrganizationStatus(leadId: number, status: string) {
  const userId = await requireUserId();
  const database = getDatabase();

  await database
    .update(b2bLeads)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.userId, userId)));

  revalidatePath(`/b2b/${leadId}`);
  revalidatePath("/b2b");
  revalidatePath("/");
}

export async function deleteOrganization(id: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await assertLeadOwnership(userId, id);

  await database
    .delete(activities)
    .where(
      and(
        eq(activities.userId, userId),
        eq(activities.entityType, "b2b"),
        eq(activities.entityId, id)
      )
    );

  await database
    .delete(b2bLeads)
    .where(and(eq(b2bLeads.id, id), eq(b2bLeads.userId, userId)));

  revalidatePath("/b2b");
  revalidatePath("/");
}

// ── People / Contacts ──────────────────────────────────────────────────────────

export async function addContact(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const leadId = Number(formData.get("leadId"));
  const name = String(formData.get("name") || "").trim();
  if (!leadId || !name) return;

  await assertLeadOwnership(userId, leadId);

  await database.insert(b2bContacts).values({
    b2bLeadId: leadId,
    name,
    role: String(formData.get("role") || "").trim() || null,
    email: String(formData.get("email") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
    linkedinUrl: String(formData.get("linkedinUrl") || "").trim() || null,
    notes: String(formData.get("notes") || "").trim() || null,
  });

  revalidatePath(`/b2b/${leadId}`);
}

export async function deleteContact(contactId: number, leadId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await assertLeadOwnership(userId, leadId);

  await database
    .delete(b2bContacts)
    .where(
      and(eq(b2bContacts.id, contactId), eq(b2bContacts.b2bLeadId, leadId))
    );

  revalidatePath(`/b2b/${leadId}`);
}

// ── Follow-ups / Conversations ─────────────────────────────────────────────────

export async function addConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const activityDate =
    parseOptionalDate(formData.get("activityDate")) ?? new Date();

  if (!leadId || !summary) return;

  await assertLeadOwnership(userId, leadId);

  await database.insert(activities).values({
    userId,
    entityType: "b2b",
    entityId: leadId,
    contactName,
    label,
    activityDate,
    type,
    summary,
  });

  await database
    .update(b2bLeads)
    .set({ lastContactAt: new Date(), updatedAt: new Date() })
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.userId, userId)));

  revalidatePath(`/b2b/${leadId}`);
  revalidatePath("/b2b");
}

export async function updateConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const activityId = Number(formData.get("activityId"));
  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const activityDate = parseOptionalDate(formData.get("activityDate"));

  if (!activityId || !leadId || !summary) return;

  await database
    .update(activities)
    .set({ label, activityDate, type, summary })
    .where(
      and(
        eq(activities.id, activityId),
        eq(activities.userId, userId),
        eq(activities.entityId, leadId)
      )
    );

  revalidatePath(`/b2b/${leadId}`);
}

export async function deleteConversation(activityId: number, leadId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await database
    .delete(activities)
    .where(
      and(
        eq(activities.id, activityId),
        eq(activities.userId, userId),
        eq(activities.entityId, leadId)
      )
    );

  revalidatePath(`/b2b/${leadId}`);
}
