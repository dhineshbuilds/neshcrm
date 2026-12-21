import { asc } from "drizzle-orm";
import { db } from "@/db";
import { b2cLeads } from "@/db/schema";
import { CrmLayout } from "@/components/crm-layout";
import { B2CTable } from "@/components/b2c-table";

export default async function B2CPage() {
  const rows = db
    ? await db
        .select({
          id: b2cLeads.id,
          fullName: b2cLeads.fullName,
          registerNumber: b2cLeads.registerNumber,
          isDuplicate: b2cLeads.isDuplicate,
          email: b2cLeads.email,
          phone: b2cLeads.phone,
          organization: b2cLeads.organization,
          department: b2cLeads.department,
          yearOfStudy: b2cLeads.yearOfStudy,
          program: b2cLeads.program,
          paymentStatus: b2cLeads.paymentStatus,
          outreachStatus: b2cLeads.outreachStatus,
        })
        .from(b2cLeads)
        .orderBy(asc(b2cLeads.id))
    : [];

  return (
    <CrmLayout title="B2C">
      <div className="mx-auto max-w-6xl space-y-4">
        <p className="text-sm text-gray-500">
          Individual contacts with payment and outreach status.
        </p>
        <B2CTable rows={rows} />
      </div>
    </CrmLayout>
  );
}
