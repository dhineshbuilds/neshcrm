import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getWorkspaceFeedback } from "@/features/feedback/queries";
import { FeedbackView } from "@/features/feedback/components/feedback-view";

export default async function WorkspaceFeedbackPage({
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

  const items = await getWorkspaceFeedback(userId, workspaceId);

  return <FeedbackView workspaceId={workspaceId} items={items} />;
}
