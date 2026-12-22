import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getWorkspaceNotesData } from "@/features/notes/queries";
import { NotesView } from "@/features/notes/components/notes-view";

export default async function WorkspaceNotesPage({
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

  const { folders, notes } = await getWorkspaceNotesData(userId, workspaceId);

  return (
    <NotesView workspaceId={workspaceId} folders={folders} notes={notes} />
  );
}
