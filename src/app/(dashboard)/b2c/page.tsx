import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2CContacts } from "@/features/b2c/queries";
import { B2CTable } from "@/features/b2c/components/b2c-table";

export default async function B2CPage() {
  const rows = await getB2CContacts();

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
