import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2CContacts } from "@/features/b2c/queries";
import { B2CTable } from "@/features/b2c/components/b2c-table";

export default async function WorkspaceB2CPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const rows = await getB2CContacts(userId, workspaceId);

  return (
    <CrmLayout workspaceId={workspaceId} title="B2C">
      <div className="mx-auto max-w-6xl space-y-4">
        <p className="text-sm text-gray-500">
          Individual contacts with payment, status, and follow-up tracking.
        </p>
        <B2CTable workspaceId={workspaceId} rows={rows} />
      </div>
    </CrmLayout>
  );
}
