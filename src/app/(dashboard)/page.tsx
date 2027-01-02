import { auth, signOut } from "@/lib/auth";
import { getUserWorkspaces } from "@/features/workspaces/queries";
import { WorkspacesHub } from "@/features/workspaces/components/workspaces-hub";
import { LandingPage } from "@/components/marketing/landing-page";

export default async function HomePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId) {
    return <LandingPage />;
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
