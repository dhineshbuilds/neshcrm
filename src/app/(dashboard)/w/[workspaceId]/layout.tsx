import { notFound, redirect } from "next/navigation";
import { getSession, signOut } from "@/lib/auth";
import { getSidebarCounts } from "@/lib/counts";
import {
  getUserWorkspaces,
  getWorkspaceById,
} from "@/features/workspaces/queries";
import { AppShell } from "@/components/layout/app-shell";

export default async function WorkspaceLayout({
  params,
  children,
}: {
  params: Promise<{ workspaceId: string }>;
  children: React.ReactNode;
}) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!session?.user || !userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const [currentWorkspace, workspaces, counts] = await Promise.all([
    getWorkspaceById(userId, workspaceId),
    getUserWorkspaces(userId),
    getSidebarCounts(workspaceId),
  ]);

  if (!currentWorkspace) {
    notFound();
  }

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AppShell
      user={session.user}
      currentWorkspace={currentWorkspace}
      workspaces={workspaces}
      counts={counts}
      signOutAction={handleSignOut}
    >
      {children}
    </AppShell>
  );
}
