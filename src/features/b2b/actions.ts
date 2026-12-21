"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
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

async function assertLeadInWorkspace(workspaceId: number, leadId: number) {
  const database = getDatabase();
  const rows = await database
    .select({ id: b2bLeads.id })
    .from(b2bLeads)
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.workspaceId, workspaceId)))
    .limit(1);

  if (!rows[0]) {
    throw new Error("Organization not found");
  }
}

// ── Organizations ──────────────────────────────────────────────────────────────

export async function createOrganization(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!workspaceId || !organization) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database.insert(b2bLeads).values({
    userId,
    workspaceId,
    organization,
    segment,
    location,
    status,
  });

  revalidatePath(`/w/${workspaceId}/b2b`);
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath("/");
}

export async function updateOrganization(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!workspaceId || !id || !organization) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(b2bLeads)
    .set({ organization, segment, location, status, updatedAt: new Date() })
    .where(and(eq(b2bLeads.id, id), eq(b2bLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2b`);
  revalidatePath(`/w/${workspaceId}/b2b/${id}`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function updateOrganizationStatus(
  workspaceId: number,
  leadId: number,
  status: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(b2bLeads)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
  revalidatePath(`/w/${workspaceId}/b2b`);
  revalidatePath(`/w/${workspaceId}`);
}

export async function deleteOrganization(workspaceId: number, id: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertLeadInWorkspace(workspaceId, id);

  await database
    .delete(activities)
    .where(
      and(
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityType, "b2b"),
        eq(activities.entityId, id)
      )
    );

  await database
    .delete(b2bLeads)
    .where(and(eq(b2bLeads.id, id), eq(b2bLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2b`);
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath("/");
}

// ── People / Contacts ──────────────────────────────────────────────────────────

export async function addContact(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const leadId = Number(formData.get("leadId"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !leadId || !name) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertLeadInWorkspace(workspaceId, leadId);

  await database.insert(b2bContacts).values({
    b2bLeadId: leadId,
    name,
    role: String(formData.get("role") || "").trim() || null,
    email: String(formData.get("email") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
    linkedinUrl: String(formData.get("linkedinUrl") || "").trim() || null,
    notes: String(formData.get("notes") || "").trim() || null,
  });

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
}

export async function updateContact(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const leadId = Number(formData.get("leadId"));
  const contactId = Number(formData.get("contactId"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !leadId || !contactId || !name) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertLeadInWorkspace(workspaceId, leadId);

  const existing = await database
    .select({ name: b2bContacts.name })
    .from(b2bContacts)
    .where(
      and(eq(b2bContacts.id, contactId), eq(b2bContacts.b2bLeadId, leadId))
    )
    .limit(1);

  const previousName = existing[0]?.name;
  if (!previousName) return;

  await database
    .update(b2bContacts)
    .set({
      name,
      role: String(formData.get("role") || "").trim() || null,
      email: String(formData.get("email") || "").trim() || null,
      phone: String(formData.get("phone") || "").trim() || null,
      notes: String(formData.get("notes") || "").trim() || null,
    })
    .where(
      and(eq(b2bContacts.id, contactId), eq(b2bContacts.b2bLeadId, leadId))
    );

  // Keep follow-up links intact if the person's name changed
  if (previousName !== name) {
    await database
      .update(activities)
      .set({ contactName: name })
      .where(
        and(
          eq(activities.workspaceId, workspaceId),
          eq(activities.entityType, "b2b"),
          eq(activities.entityId, leadId),
          eq(activities.contactName, previousName)
        )
      );
  }

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
}

export async function deleteContact(
  workspaceId: number,
  contactId: number,
  leadId: number
) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertLeadInWorkspace(workspaceId, leadId);

  await database
    .delete(b2bContacts)
    .where(
      and(eq(b2bContacts.id, contactId), eq(b2bContacts.b2bLeadId, leadId))
    );

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
}

// ── Follow-ups / Conversations ─────────────────────────────────────────────────

export async function addConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const contactName = String(formData.get("contactName") || "").trim() || null;
  const activityDate =
    parseOptionalDate(formData.get("activityDate")) ?? new Date();

  if (!workspaceId || !leadId || !summary) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);
  await assertLeadInWorkspace(workspaceId, leadId);

  await database.insert(activities).values({
    userId,
    workspaceId,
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
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
  revalidatePath(`/w/${workspaceId}/b2b`);
}

export async function updateConversation(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const activityId = Number(formData.get("activityId"));
  const leadId = Number(formData.get("leadId"));
  const summary = String(formData.get("summary") || "").trim();
  const type = String(formData.get("type") || "call").trim();
  const label = String(formData.get("label") || "").trim() || null;
  const activityDate = parseOptionalDate(formData.get("activityDate"));

  if (!workspaceId || !activityId || !leadId || !summary) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(activities)
    .set({ label, activityDate, type, summary })
    .where(
      and(
        eq(activities.id, activityId),
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityId, leadId)
      )
    );

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
}

export async function deleteConversation(
  workspaceId: number,
  activityId: number,
  leadId: number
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
        eq(activities.entityId, leadId)
      )
    );

  revalidatePath(`/w/${workspaceId}/b2b/${leadId}`);
}
