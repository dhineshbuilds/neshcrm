import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { getSidebarCounts } from "@/lib/counts";
import { AppShell } from "@/components/layout/app-shell";

export async function CrmLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId) {
    redirect("/login");
  }

  const counts = await getSidebarCounts(userId);

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AppShell
      title={title}
      user={session.user}
      counts={counts}
      signOutAction={handleSignOut}
    >
      {children}
    </AppShell>
  );
}
