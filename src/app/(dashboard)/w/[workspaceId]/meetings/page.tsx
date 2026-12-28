import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getWorkspaceMeetings } from "@/features/meetings/queries";
import { MeetingsView } from "@/features/meetings/components/meetings-view";

export default async function WorkspaceMeetingsPage({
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

  const { items, targets, calendarConnected } = await getWorkspaceMeetings(
    userId,
    workspaceId
  );

  return (
    <MeetingsView
      workspaceId={workspaceId}
      items={items}
      targets={targets}
      calendarConnected={calendarConnected}
    />
  );
}
