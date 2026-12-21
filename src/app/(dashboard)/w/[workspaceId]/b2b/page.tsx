import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getB2BOrganizations } from "@/features/b2b/queries";
import { B2BTable } from "@/features/b2b/components/b2b-table";

export default async function WorkspaceB2BPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const rows = await getB2BOrganizations(userId, workspaceId);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <p className="text-sm text-gray-500">
        Organizations, companies, and institutions in this workspace.
      </p>
      <B2BTable workspaceId={workspaceId} rows={rows} />
    </div>
  );
}
