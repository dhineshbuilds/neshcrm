import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2BOrganizationDetail } from "@/features/b2b/queries";
import { B2BOrgDetail } from "@/features/b2b/components/b2b-org-detail";

export default async function WorkspaceB2BDetailPage({
  params,
}: {
  params: Promise<{ workspaceId: string; id: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawWsId, id } = await params;
  const workspaceId = Number(rawWsId);
  const leadId = Number(id);
  if (
    !Number.isInteger(workspaceId) ||
    workspaceId <= 0 ||
    !Number.isInteger(leadId) ||
    leadId <= 0
  ) {
    notFound();
  }

  const detail = await getB2BOrganizationDetail(userId, workspaceId, leadId);
  if (!detail) {
    notFound();
  }

  return (
    <CrmLayout workspaceId={workspaceId} title={detail.org.organization}>
      <B2BOrgDetail
        workspaceId={workspaceId}
        org={detail.org}
        contacts={detail.contacts}
        conversations={detail.conversations}
      />
    </CrmLayout>
  );
}
