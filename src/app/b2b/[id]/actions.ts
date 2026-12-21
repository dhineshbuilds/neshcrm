"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { b2bLeads, b2bContacts, activities } from "@/db/schema";

async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
}

export async function updateOrganizationStatus(leadId: number, status: string) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  await db
    .update(b2bLeads)
    .set({ status, updatedAt: new Date() })
    .where(eq(b2bLeads.id, leadId));

  revalidatePath(`/b2b/${leadId}`);
  revalidatePath("/b2b");
  revalidatePath("/");
}

export async function addContact(formData: FormData) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  const leadId = Number(formData.get("leadId"));
  const name = String(formData.get("name") || "").trim();
  if (!leadId || !name) return;

  await db.insert(b2bContacts).values({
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
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  await db.delete(b2bContacts).where(eq(b2bContacts.id, contactId));
  revalidatePath(`/b2b/${leadId}`);
}

export async function addConversation(formData: FormData) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const dateRaw = String(formData.get("activityDate") || "").trim();
  const activityDate = dateRaw ? new Date(`${dateRaw}T12:00:00.000Z`) : new Date();

  if (!leadId || !summary) return;

  await db.insert(activities).values({
    entityType: "b2b",
    entityId: leadId,
    contactName,
    label,
    activityDate,
    type,
    summary,
  });

  await db
    .update(b2bLeads)
    .set({ lastContactAt: new Date(), updatedAt: new Date() })
    .where(eq(b2bLeads.id, leadId));

  revalidatePath(`/b2b/${leadId}`);
  revalidatePath("/b2b");
}

export async function updateConversation(formData: FormData) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  const activityId = Number(formData.get("activityId"));
  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const dateRaw = String(formData.get("activityDate") || "").trim();
  const activityDate = dateRaw ? new Date(`${dateRaw}T12:00:00.000Z`) : null;

  if (!activityId || !leadId || !summary) return;

  await db
    .update(activities)
    .set({
      label,
      activityDate,
      type,
      summary,
    })
    .where(eq(activities.id, activityId));

  revalidatePath(`/b2b/${leadId}`);
}

export async function deleteConversation(activityId: number, leadId: number) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  await db.delete(activities).where(eq(activities.id, activityId));
  revalidatePath(`/b2b/${leadId}`);
}
