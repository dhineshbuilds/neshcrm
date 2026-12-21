import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2bContacts, activities } from "@/db/schema";
import { CrmLayout } from "@/components/crm-layout";
import { B2BOrgDetail } from "@/components/b2b-org-detail";

export default async function B2BDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const leadId = Number(id);
  if (!Number.isInteger(leadId) || leadId <= 0 || !db) {
    notFound();
  }

  const [orgRows, contacts, convs] = await Promise.all([
    db
      .select({
        id: b2bLeads.id,
        organization: b2bLeads.organization,
        segment: b2bLeads.segment,
        location: b2bLeads.location,
        status: b2bLeads.status,
      })
      .from(b2bLeads)
      .where(eq(b2bLeads.id, leadId))
      .limit(1),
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
        and(eq(activities.entityType, "b2b"), eq(activities.entityId, leadId))
      )
      .orderBy(desc(activities.activityDate), desc(activities.createdAt)),
  ]);

  const org = orgRows[0];
  if (!org) {
    notFound();
  }

  return (
    <CrmLayout title={org.organization}>
      <B2BOrgDetail
        org={org}
        contacts={contacts}
        conversations={convs.map((c) => ({
          ...c,
          activityDate: c.activityDate ? c.activityDate.toISOString() : null,
          createdAt: c.createdAt.toISOString(),
        }))}
      />
    </CrmLayout>
  );
}
