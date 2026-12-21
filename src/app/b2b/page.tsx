import { asc } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads } from "@/db/schema";
import { CrmLayout } from "@/components/crm-layout";
import { B2BTable } from "@/components/b2b-table";

export default async function B2BPage() {
  const rows = db
    ? await db
        .select({
          id: b2bLeads.id,
          organization: b2bLeads.organization,
          segment: b2bLeads.segment,
          location: b2bLeads.location,
          status: b2bLeads.status,
        })
        .from(b2bLeads)
        .orderBy(asc(b2bLeads.id))
    : [];

  return (
    <CrmLayout title="B2B">
      <div className="mx-auto max-w-6xl space-y-4">
        <p className="text-sm text-gray-500">
          Organizations, companies, and institutions in your pipeline.
        </p>
        <B2BTable rows={rows} />
      </div>
    </CrmLayout>
  );
}
