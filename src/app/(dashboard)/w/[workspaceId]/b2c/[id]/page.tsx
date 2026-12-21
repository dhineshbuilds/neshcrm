import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getB2CContactDetail } from "@/features/b2c/queries";
import { B2CContactDetail } from "@/features/b2c/components/b2c-contact-detail";

export default async function WorkspaceB2CDetailPage({
  params,
}: {
  params: Promise<{ workspaceId: string; id: string }>;
}) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawWsId, id } = await params;
  const workspaceId = Number(rawWsId);
  const contactId = Number(id);
  if (
    !Number.isInteger(workspaceId) ||
    workspaceId <= 0 ||
    !Number.isInteger(contactId) ||
    contactId <= 0
  ) {
    notFound();
  }

  const detail = await getB2CContactDetail(userId, workspaceId, contactId);
  if (!detail) {
    notFound();
  }

  return (
    <B2CContactDetail
      workspaceId={workspaceId}
      contact={detail.contact}
      conversations={detail.conversations}
    />
  );
}
