import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, b2cLeads } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import type { B2CConversationItem, B2CRow } from "@/features/b2c/types";

export async function getB2CContacts(
  userId: string,
  workspaceId: number
): Promise<B2CRow[]> {
  if (!db || !userId || !workspaceId) return [];

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return [];

  return db
    .select({
      id: b2cLeads.id,
      fullName: b2cLeads.fullName,
      email: b2cLeads.email,
      phone: b2cLeads.phone,
      linkedinUrl: b2cLeads.linkedinUrl,
      location: b2cLeads.location,
      organization: b2cLeads.organization,
      program: b2cLeads.program,
      paymentStatus: b2cLeads.paymentStatus,
      outreachStatus: b2cLeads.outreachStatus,
      notes: b2cLeads.notes,
    })
    .from(b2cLeads)
    .where(eq(b2cLeads.workspaceId, workspaceId))
    .orderBy(asc(b2cLeads.id));
}

export async function getB2CContactDetail(
  userId: string,
  workspaceId: number,
  contactId: number
): Promise<{
  contact: B2CRow;
  conversations: B2CConversationItem[];
} | null> {
  if (!db || !userId || !workspaceId || !contactId) return null;

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return null;

  const rows = await db
    .select({
      id: b2cLeads.id,
      fullName: b2cLeads.fullName,
      email: b2cLeads.email,
      phone: b2cLeads.phone,
      linkedinUrl: b2cLeads.linkedinUrl,
      location: b2cLeads.location,
      organization: b2cLeads.organization,
      program: b2cLeads.program,
      paymentStatus: b2cLeads.paymentStatus,
      outreachStatus: b2cLeads.outreachStatus,
      notes: b2cLeads.notes,
    })
    .from(b2cLeads)
    .where(
      and(eq(b2cLeads.id, contactId), eq(b2cLeads.workspaceId, workspaceId))
    )
    .limit(1);

  const contact = rows[0];
  if (!contact) return null;

  const convs = await db
    .select({
      id: activities.id,
      label: activities.label,
      activityDate: activities.activityDate,
      type: activities.type,
      summary: activities.summary,
      createdAt: activities.createdAt,
    })
    .from(activities)
    .where(
      and(
        eq(activities.workspaceId, workspaceId),
        eq(activities.entityType, "b2c"),
        eq(activities.entityId, contactId)
      )
    )
    .orderBy(desc(activities.activityDate), desc(activities.createdAt));

  return {
    contact,
    conversations: convs.map((c) => ({
      ...c,
      activityDate: c.activityDate ? c.activityDate.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}
