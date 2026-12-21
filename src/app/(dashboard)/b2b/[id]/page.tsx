import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getB2BOrganizationDetail } from "@/features/b2b/queries";
import { B2BOrgDetail } from "@/features/b2b/components/b2b-org-detail";

export default async function B2BDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { id } = await params;
  const leadId = Number(id);
  if (!Number.isInteger(leadId) || leadId <= 0) {
    notFound();
  }

  const detail = await getB2BOrganizationDetail(userId, leadId);
  if (!detail) {
    notFound();
  }

  return (
    <CrmLayout title={detail.org.organization}>
      <B2BOrgDetail
        org={detail.org}
        contacts={detail.contacts}
        conversations={detail.conversations}
      />
    </CrmLayout>
  );
}
