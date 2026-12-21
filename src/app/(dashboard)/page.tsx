import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { getUserWorkspaces } from "@/features/workspaces/queries";
import { WorkspacesHub } from "@/features/workspaces/components/workspaces-hub";

export default async function OrganizationsHubPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId) {
    redirect("/login");
  }

  const workspaces = await getUserWorkspaces(userId);

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <WorkspacesHub
      user={session.user}
      workspaces={workspaces}
      signOutAction={handleSignOut}
    />
  );
}
