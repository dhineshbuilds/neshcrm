import { notFound, redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { getSidebarCounts } from "@/lib/counts";
import {
  getUserWorkspaces,
  getWorkspaceById,
} from "@/features/workspaces/queries";
import { AppShell } from "@/components/layout/app-shell";

export async function CrmLayout({
  workspaceId,
  title,
  children,
}: {
  workspaceId: number;
  title: string;
  children: React.ReactNode;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId) {
    redirect("/login");
  }

  const [currentWorkspace, workspaces, counts] = await Promise.all([
    getWorkspaceById(userId, workspaceId),
    getUserWorkspaces(userId),
    getSidebarCounts(userId, workspaceId),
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
      title={title}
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
