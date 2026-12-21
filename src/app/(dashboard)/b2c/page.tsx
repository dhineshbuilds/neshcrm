import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2CContacts } from "@/features/b2c/queries";
import { B2CTable } from "@/features/b2c/components/b2c-table";

export default async function B2CPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const rows = await getB2CContacts(userId);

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
