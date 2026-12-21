import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2BOrganizations } from "@/features/b2b/queries";
import { B2BTable } from "@/features/b2b/components/b2b-table";

export default async function B2BPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const rows = await getB2BOrganizations(userId);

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
