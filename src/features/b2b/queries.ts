import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2bContacts, activities } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import type {
  B2BContactItem,
  B2BConversationItem,
  B2BRow,
} from "@/features/b2b/types";

export async function getB2BOrganizations(
  userId: string,
  workspaceId: number
): Promise<B2BRow[]> {
  if (!db || !userId || !workspaceId) return [];

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return [];

  return db
    .select({
      id: b2bLeads.id,
      organization: b2bLeads.organization,
      segment: b2bLeads.segment,
      location: b2bLeads.location,
      status: b2bLeads.status,
    })
    .from(b2bLeads)
    .where(eq(b2bLeads.workspaceId, workspaceId))
    .orderBy(asc(b2bLeads.id));
}

export async function getB2BOrganizationDetail(
  userId: string,
  workspaceId: number,
  leadId: number
): Promise<{
  org: B2BRow;
  contacts: B2BContactItem[];
  conversations: B2BConversationItem[];
} | null> {
  if (!db || !userId || !workspaceId) return null;

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return null;

  const orgRows = await db
    .select({
      id: b2bLeads.id,
      organization: b2bLeads.organization,
      segment: b2bLeads.segment,
      location: b2bLeads.location,
      status: b2bLeads.status,
    })
    .from(b2bLeads)
    .where(and(eq(b2bLeads.id, leadId), eq(b2bLeads.workspaceId, workspaceId)))
    .limit(1);

  const org = orgRows[0];
  if (!org) return null;

  const [contacts, convs] = await Promise.all([
    db
      .select({
        id: b2bContacts.id,
        name: b2bContacts.name,
        role: b2bContacts.role,
        email: b2bContacts.email,
        phone: b2bContacts.phone,
        linkedinUrl: b2bContacts.linkedinUrl,
        notes: b2bContacts.notes,
      })
      .from(b2bContacts)
      .where(eq(b2bContacts.b2bLeadId, leadId))
      .orderBy(asc(b2bContacts.id)),
    db
      .select({
        id: activities.id,
        contactName: activities.contactName,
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
          eq(activities.entityType, "b2b"),
          eq(activities.entityId, leadId)
        )
      )
      .orderBy(desc(activities.activityDate), desc(activities.createdAt)),
  ]);

  return {
    org,
    contacts,
    conversations: convs.map((c) => ({
      ...c,
      activityDate: c.activityDate ? c.activityDate.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}
